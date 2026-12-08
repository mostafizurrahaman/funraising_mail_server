import type { TMulterFile } from "../../types/multer.types";
import { Auth } from "../Auth/auth.model";
import type {
   TGetAllBookingQuery,
   TGkvBookingPayloadType,
   TPayForBookingByID,
   TPrivateBookingPayloadType,
} from "./booking.validation";
import { AppError } from "../../errors";
import httpStatus from "http-status";
import { AuthRole, AuthStatus } from "../Auth/auth.constant";
import { Driver } from "../Driver";
import { generateUniqueBookingNumber, prepareRideDateTime, calculateDistance, calculatePickupTime } from "./booking.utils";
import { uploadMultipleFilesIntoCloudinary } from "../../utils/upload-file-into-cloudinary";
import { uploadBufferIntoCloudinary } from "../../utils/upload-buffer-into-cloudinary";
import { generateInvoicePDF } from "../../utils/pdf-generator";
import { Booking, GkvBooking, PrivateBooking } from "./booking.model";
import {
   BookingPaymentStatus,
   BookingStatus,
   BookingStatusValues,
   BookingType,
   PaymentMethod,
   type TBookingPaymentStatusType,
   type TBookingStatusType,
   type TPaymentMethodType,
} from "./booking.constant";
import { Pricing } from "../Pricing";
import { Surcharge, type ISurcharge, type ISurchargeDoc } from "../Surcharge";
import mongoose, { Types, type PipelineStage } from "mongoose";
import type { IAuthDoc } from "../Auth/auth.interface";
import { Transaction, TransactionStatus } from "../Transaction";
import { TrackingState } from "../TrackingState";
import { getIO } from "../../configs/socket";
import { t, type TranslationKey } from "../../locale";

const BOOKING_STATUS_KEYS: Record<TBookingStatusType, TranslationKey> = {
   [BookingStatus.NEW]: "booking.status.new",
   [BookingStatus.ASSIGNED]: "booking.status.assigned",
   [BookingStatus.ACCEPTED]: "booking.status.accepted",
   [BookingStatus.APPROACHING_PICKUP]: "booking.status.approachingPickup",
   [BookingStatus.AT_PICKUP]: "booking.status.atPickup",
   [BookingStatus.IN_TRANSIT]: "booking.status.inTransit",
   [BookingStatus.AT_DESTINATION]: "booking.status.atDestination",
   [BookingStatus.WAITING]: "booking.status.waiting",
   [BookingStatus.RETURN_TRIP]: "booking.status.returnTrip",
   [BookingStatus.COMPLETED]: "booking.status.completed",
   [BookingStatus.CANCELLED]: "booking.status.cancelled",
};

const PAYMENT_STATUS_KEYS: Record<TBookingPaymentStatusType, TranslationKey> = {
   [BookingPaymentStatus.PENDING]: "booking.paymentStatus.pending",
   [BookingPaymentStatus.PAYMENT_SUBMITTED]:
      "booking.paymentStatus.paymentSubmitted",
   [BookingPaymentStatus.PAID]: "booking.paymentStatus.paid",
   [BookingPaymentStatus.FAILED]: "booking.paymentStatus.failed",
   [BookingPaymentStatus.REFUNDED]: "booking.paymentStatus.refunded",
};

const PAYMENT_METHOD_KEYS: Record<TPaymentMethodType, TranslationKey> = {
   [PaymentMethod.CASH]: "booking.paymentMethod.cash",
   [PaymentMethod.CARD]: "booking.paymentMethod.card",
   [PaymentMethod.BANK_TRANSFER]: "booking.paymentMethod.bankTransfer",
   [PaymentMethod.ONLINE]: "booking.paymentMethod.online",
};

const translateBookingStatus = (status?: string): string => {
   if (!status) return "";
   const key = BOOKING_STATUS_KEYS[status as TBookingStatusType];
   return key ? t(key) : status;
};

const translatePaymentStatus = (status?: string): string => {
   if (!status) return "";
   const key = PAYMENT_STATUS_KEYS[status as TBookingPaymentStatusType];
   return key ? t(key) : status;
};

const translatePaymentMethod = (method?: string): string => {
   if (!method) return "";
   const key = PAYMENT_METHOD_KEYS[method as TPaymentMethodType];
   return key ? t(key) : method;
};

const createGkbBooking = async (
   payload: TGkvBookingPayloadType,
   prescriptionFiles: TMulterFile[],
) => {
   console.log(prescriptionFiles);
   const {
      patientName,
      phone,
      pickupAddress,
      pickupLongitude,
      pickupLatitude,
      destinationAddress,
      destinationLongitude,
      destinationLatitude,
      rideDate,
      desiredArrivalTime,
      tripIntent,
      insuranceName,
      insuranceNumber,
      vehicleType,
      prescriptionReason,
      notes,
      companyId,
   } = payload;

   // ?? Check  is company exists :
   const company = await Auth.findOne({
      _id: companyId,
   });

   if (!company) {
      throw new AppError(httpStatus.NOT_FOUND, t("booking.errors.companyNotFound"));
   }

   if (company.status !== AuthStatus.ACTIVE) {
      throw new AppError(httpStatus.BAD_REQUEST, t("booking.errors.companyNotActive"));
   }

   // ?? Check  this company has any driver ?:
   const drivers = await Driver.find({
      company: company?._id,
   });

   if (drivers.length < 1) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.companyHasNoDrivers"),
      );
   }
   // ?? Ride Date and time
   const {
      rideDate: rdDate,
      desiredArrivalTime: rdTime,
      rideAt,
   } = prepareRideDateTime(rideDate, desiredArrivalTime);

   if (rideAt.getTime() < new Date().getTime()) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.rideDateInPast"),
      );
   }

   // ?? Calculate distance (km)
   const distance = calculateDistance(
      pickupLongitude,
      pickupLatitude,
      destinationLongitude,
      destinationLatitude,
   );

   if (distance <= 0) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.distanceMustBePositive"),
      );
   }

   // Estimated Time
   const estTime = Math.max(5, Math.round((distance / 32) * 60));

   // Calculate Pickup Time
   const calculatedPickupTime = calculatePickupTime(desiredArrivalTime, estTime);

   // ?? Generate Booking Number:
   const bookingNumber = await generateUniqueBookingNumber();

   // ?? Upload Files If Prescription  provided:
   let fileUrls: string[] = [];
   if (prescriptionFiles?.length > 0) {
      const files = await uploadMultipleFilesIntoCloudinary(
         prescriptionFiles,
         "prescriptions",
      );

      if (files?.length > 0) fileUrls = files;
   }

   // ??
   console.log(fileUrls);

   const gkvBooking = await GkvBooking.create({
      bookingNumber,
      company: company?._id,
      patientName,
      phone,
      bookingType: BookingType.GKV,

      // Pickup Address:
      pickupAddress,
      pickupLocation: {
         type: "Point",
         coordinates: [pickupLongitude, pickupLatitude],
      },

      // Destination Address:
      destinationAddress,
      destinationLocation: {
         type: "Point",
         coordinates: [destinationLongitude, destinationLatitude],
      },

      // Date and time:
      rideDate: rdDate,
      desiredArrivalTime: rdTime,
      tripIntent: tripIntent as "ONE_WAY" | "ROUND_TRIP",
      calculatedPickupTime,
      rideAt: rideAt,

      // Estimation and calculation :
      estimatedDistance: distance,
      estimatedRidingTime: estTime,

      platformFee: 2, // 2 eur
      notes,
      bookingStatus: BookingStatus.NEW,

      // GKB RELATED FIELDS :
      insuranceName,
      insuranceNumber,
      vehicleType,
      prescriptionReason,
      prescriptionAttached: fileUrls?.length > 0,
      prescriptionFiles: fileUrls,
   });

   // Emit socket event to the company room
   try {
      getIO()
         .to(`company_room_${company?._id}`)
         .emit("new_booking", gkvBooking);
   } catch (error) {
      console.error("Socket error on new GKV booking:", error);
   }

   // Note: No customer invoice is generated for GKV bookings as they are free for the customer.
   // The platform fee of 2 EUR is recorded in the model and billed to the company separately.

   return gkvBooking;
};

const createPrivateBooking = async (payload: TPrivateBookingPayloadType) => {
   const {
      patientName,
      phone,
      pickupAddress,
      pickupLongitude,
      pickupLatitude,
      destinationAddress,
      destinationLongitude,
      destinationLatitude,
      rideDate,
      desiredArrivalTime,
      tripIntent,
      notes,
      companyId,

      // Private booking related fields:
      bookingCharges,
   } = payload;

   // ?? Check  is company exists :
   const company = await Auth.findOne({
      _id: companyId,
   });

   if (!company) {
      throw new AppError(httpStatus.NOT_FOUND, t("booking.errors.companyNotFound"));
   }

   if (company.status !== AuthStatus.ACTIVE) {
      throw new AppError(httpStatus.BAD_REQUEST, t("booking.errors.companyNotActive"));
   }

   // ?? Check  this company has any driver ?:
   const drivers = await Driver.find({
      company: company?._id,
   });

   if (drivers.length < 1) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.companyHasNoDrivers"),
      );
   }

   // ?? Retrieved the global pricing:
   const basePricing = await Pricing.findOne();

   if (!basePricing || !basePricing.baseFare || !basePricing.perKm) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("booking.errors.globalPricingNotSetup"),
      );
   }

   // ?? Selected surcharge:
   const surcharges: ISurchargeDoc[] = [];
   if (
      bookingCharges &&
      Array.isArray(bookingCharges) &&
      bookingCharges?.length > 0
   ) {
      const uniqueBookingCharges = [...new Set(bookingCharges)];

      const companySurcharges = await Surcharge.find({
         _id: {
            $in: uniqueBookingCharges,
         },
         user: companyId,
      }).populate("globalSurcharge");

      if (companySurcharges?.length < uniqueBookingCharges.length) {
         throw new AppError(
            httpStatus.BAD_REQUEST,
            t("booking.errors.invalidBookingOptions"),
         );
      }

      surcharges.push(...companySurcharges);
   }

   const surchargeIds = surcharges?.map((item) => item._id);
   const snapShot = surcharges.map((item) => {
      const gSurcharge: any = item.globalSurcharge;
      return {
         label: gSurcharge?.label || "Unknown Surcharge",
         amount: item.amount,
      };
   });

   // ?? Ride Date and time
   const {
      rideDate: rdDate,
      desiredArrivalTime: rdTime,
      rideAt,
   } = prepareRideDateTime(rideDate, desiredArrivalTime);

   if (rideAt.getTime() < new Date().getTime()) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.rideDateInPast"),
      );
   }

   // ?? Calculate distance (km)
   const distance = calculateDistance(
      pickupLongitude,
      pickupLatitude,
      destinationLongitude,
      destinationLatitude,
   );

   if (distance <= 0) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.distanceMustBePositive"),
      );
   }

   // Estimated Time
   const estTime = Math.max(5, Math.round((distance / 32) * 60));

   // Calculate Pickup Time
   const calculatedPickupTime = calculatePickupTime(desiredArrivalTime, estTime);

   // ?? Generate Booking Number:
   const bookingNumber = await generateUniqueBookingNumber();

   // ?? Base Pricing :
   const distancePricePerKm = Number(basePricing.perKm) * distance;

   const additionalSurcharge = surcharges.reduce(
      (acc: number, surcharge: ISurcharge) => {
         acc = acc + Math.max(surcharge.amount, 0);
         return acc;
      },
      0,
   );

   const estimatedFixedPrice = Number(
      Math.max(
         Number(basePricing.baseFare) +
            distancePricePerKm +
            additionalSurcharge,
         0,
      ).toFixed(2),
   );

   const privateBooking = await PrivateBooking.create({
      bookingNumber,
      company: company?._id,
      patientName,
      phone,
      bookingType: BookingType.PRIVATE,

      // Pickup Address:
      pickupAddress,
      pickupLocation: {
         type: "Point",
         coordinates: [pickupLongitude, pickupLatitude],
      },

      // Destination Address:
      destinationAddress,
      destinationLocation: {
         type: "Point",
         coordinates: [destinationLongitude, destinationLatitude],
      },

      // Date and time:
      rideDate: rdDate,
      desiredArrivalTime: rdTime,
      tripIntent: tripIntent as "ONE_WAY" | "ROUND_TRIP",
      calculatedPickupTime,
      rideAt: rideAt,

      // Estimation and calculation :
      estimatedDistance: distance,
      estimatedRidingTime: estTime,

      platformFee: 2, // 2 eur
      notes: notes as string,
      bookingStatus: BookingStatus.NEW,

      // Private RELATED FIELDS :
      basePrice: Math.max(Number(basePricing.baseFare), 0),
      pricePerKm: Math.max(Number(basePricing.perKm), 0),
      bookingCharges: surchargeIds,
      bookingChargeSnapshot: JSON.stringify(snapShot),
      estimatedFixedPrice,
      paymentStatus: BookingPaymentStatus.PENDING,
   });

   // Emit socket event to the company room
   try {
      getIO()
         .to(`company_room_${company?._id}`)
         .emit("new_booking", privateBooking);
   } catch (error) {
      console.error("Socket error on new private booking:", error);
   }

   // Generate and upload PDF Invoice
   try {
      const items = [
         { label: "Base Fare", amount: Math.max(Number(basePricing.baseFare), 0) },
         { label: `Distance (${distance} km)`, amount: distancePricePerKm },
      ];
      
      surcharges.forEach(surcharge => {
         const gSurcharge: any = surcharge.globalSurcharge;
         items.push({ label: gSurcharge?.label || "Unknown Surcharge", amount: surcharge.amount });
      });

      const invoiceData = {
         invoiceNumber: `INV-${bookingNumber}`,
         date: new Date(),
         companyName: company.name,
         customerName: patientName,
         customerPhone: phone,
         pickupAddress,
         destinationAddress,
         items,
         totalAmount: estimatedFixedPrice,
      };
      
      const pdfBuffer = await generateInvoicePDF(invoiceData);
      const invoiceResult = await uploadBufferIntoCloudinary(pdfBuffer, "invoices", `invoice-${bookingNumber}`);
      
      if (invoiceResult?.secure_url) {
         privateBooking.invoiceUrl = invoiceResult.secure_url;
         await privateBooking.save();
      }
   } catch (error) {
      console.error("Failed to generate/upload Private booking invoice:", error);
   }

   return privateBooking;
};

const getBookingsFromDB = async (query: TGetAllBookingQuery) => {
   const {
      page: currentPage = 1,
      limit: currentLimit = 10,
      bookingStatus,
      paymentStatus,
      assignedDriverId,
      bookingNumber,
      companyId,
      bookingType,
      fromDate,
      toDate,
      sortBy,
      sortOrder,
      searchTerm,
      bookingId,
   } = query;

   const page = Math.max(Number(currentPage), 1);
   const limit = Number(currentLimit) || 10;

   const skip = (Number(page) - 1) * Number(limit);

   const pipeline: PipelineStage[] = [];

   const matchConditions: Record<string, unknown> = {};

   if (bookingStatus) matchConditions.bookingStatus = bookingStatus;
   if (paymentStatus) matchConditions.paymentStatus = paymentStatus;
   if (bookingNumber) matchConditions.bookingNumber = bookingNumber;
   if (bookingType) matchConditions.bookingType = bookingType;
   if (bookingId) matchConditions._id = new Types.ObjectId(bookingId);

   if (assignedDriverId) {
      matchConditions.assignedDriver = new Types.ObjectId(assignedDriverId);
   }

   if (companyId) {
      matchConditions.company = new Types.ObjectId(companyId);
   }

   if (Object.values(matchConditions)?.length > 0) {
      console.log(matchConditions);
      pipeline.push({
         $match: matchConditions,
      });
   }

   if (fromDate || toDate) {
      const dateFilter: Record<string, Date> = {};

      if (fromDate) {
         dateFilter.$gte = new Date(fromDate);
      }
      if (toDate) {
         dateFilter.$lte = new Date(toDate);
      }

      pipeline.push({
         $match: {
            createdAt: dateFilter,
         },
      });
   }

   pipeline.push(
      {
         $lookup: {
            from: "auths",
            localField: "company",
            foreignField: "_id",
            as: "companyDetails",
            pipeline: [
               {
                  $lookup: {
                     from: "companies",
                     localField: "_id",
                     foreignField: "user",
                     as: "companyProfile",
                  },
               },
               {
                  $unwind: {
                     path: "$companyProfile",
                     preserveNullAndEmptyArrays: true,
                  },
               },
            ],
         },
      },
      {
         $unwind: { path: "$companyDetails", preserveNullAndEmptyArrays: true },
      },
      {
         $lookup: {
            from: "auths",
            localField: "assignedDriver",
            foreignField: "_id",
            as: "driverDetails",
         },
      },
      { $unwind: { path: "$driverDetails", preserveNullAndEmptyArrays: true } },
      {
         $addFields: {
            // Company User
            assignedDriver: { $ifNull: ["$assignedDriver", null] },
            companyId: "$companyDetails._id",
            companyName: "$companyDetails.name",
            companyEmail: "$companyDetails.email",
            companyPhone: "$companyDetails.phone",
            companyProfileImage: "$companyDetails.profileImage",
            companyProfileId: "$companyDetails.companyProfile._id",
            companyBusinessName: "$companyDetails.companyProfile.companyName",
            companyCode: "$companyDetails.companyProfile.companyCode",
            driverId: "$driverDetails._id",
            driverName: "$driverDetails.name",
            driverEmail: "$driverDetails.email",
            driverPhone: "$driverDetails.phone",
            driverProfileImage: "$driverDetails.profileImage",
         },
      },
      {
         $project: {
            companyDetails: 0,
            driverDetails: 0,
         },
      },
   );

   const searchableFields = [
      "patientName",
      "bookingNumber",
      "pickupAddress",
      "destinationAddress",
      "driverPhone",
      "driverEmail",
      "driverName",
      "companyCode",
      "companyBusinessName",
      "companyName",
      "companyEmail",
   ];

   if (searchTerm) {
      pipeline.push({
         $match: {
            $or: searchableFields.map((field) => ({
               [field]: {
                  $regex: searchTerm,
                  $options: "i",
               },
            })),
         },
      });
   }

   if (sortBy) {
      pipeline.push({
         $sort: {
            [sortBy]: sortOrder === "asc" ? 1 : -1,
         },
      });
   }

   pipeline.push(
      { $sort: { createdAt: -1 } },
      {
         $facet: {
            data: [{ $skip: skip }, { $limit: Number(limit) }],
            meta: [{ $count: "total" }],
         },
      },
   );

   const result = await Booking.aggregate(pipeline);
   const data = result[0]?.data || [];
   const total = result[0]?.meta[0]?.total || 0;
   const totalPages = Math.ceil(total / Number(limit));

   return {
      data,
      meta: {
         page: Number(page),
         limit: Number(limit),
         total,
         totalPages,
      },
   };
};

const validateBookingForAssignment = async (bookingId: string) => {
   const booking = await Booking.findById(bookingId);

   if (!booking) {
      throw new AppError(httpStatus.NOT_FOUND, t("booking.errors.notFound"));
   }

   if (booking.assignedDriver) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.driverAlreadyAssigned"),
      );
   }

   if (
      booking.bookingStatus === BookingStatus.CANCELLED ||
      booking.bookingStatus === BookingStatus.COMPLETED
   ) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.cannotAssignInStatus", {
            status: translateBookingStatus(booking.bookingStatus),
         }),
      );
   }

   if (booking.bookingStatus !== BookingStatus.NEW) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.onlyNewCanBeAssigned", {
            status: translateBookingStatus(BookingStatus.NEW),
         }),
      );
   }

   if (booking.bookingType === BookingType.PRIVATE) {
      const privateBooking = await PrivateBooking.findById(booking._id);

      if (!privateBooking) {
         throw new AppError(
            httpStatus.NOT_FOUND,
            t("booking.errors.privateNotFound"),
         );
      }

      if (
         privateBooking.paymentMethod === PaymentMethod.BANK_TRANSFER &&
         privateBooking.paymentStatus !== BookingPaymentStatus.PAID
      ) {
         throw new AppError(
            httpStatus.BAD_REQUEST,
            t("booking.errors.bankTransferMustBePaidBeforeAssign"),
         );
      }
   }

   return booking;
};

const assignDriverByCompany = async (
   companyUser: IAuthDoc,
   bookingId: string,
   driverId: string,
) => {
   const booking = await validateBookingForAssignment(bookingId);

   if (booking.company.toString() !== companyUser._id.toString()) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("booking.errors.notBelongsToCompany"),
      );
   }

   const driverProfile = await Driver.findOne({
      user: driverId,
      company: companyUser._id,
   });

   if (!driverProfile) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("booking.errors.driverNotBelongsToCompany"),
      );
   }

   const driverUser = await Auth.findOne({
      _id: driverId,
      role: AuthRole.DRIVER,
      status: AuthStatus.ACTIVE,
   });

   if (!driverUser) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("booking.errors.driverNotFoundOrInactive"),
      );
   }

   const conflictExists = await Booking.exists({
      assignedDriver: driverId,
      rideDate: booking.rideDate,
      desiredArrivalTime: booking.desiredArrivalTime,
      bookingStatus: BookingStatus.ASSIGNED,
   });

   if (conflictExists) {
      throw new AppError(
         httpStatus.CONFLICT,
         t("booking.errors.driverScheduleConflict"),
      );
   }

   booking.assignedDriver = driverUser._id;
   booking.bookingStatus = BookingStatus.ASSIGNED;

   await booking.save();

   // Notify the driver in real-time
   try {
      getIO()
         .to(`user_room_${driverUser._id}`)
         .emit("driver_assigned", booking);
   } catch (error) {
      console.error("Socket error on driver assignment:", error);
   }

   return booking;
};

const unassignDriverByCompany = async (
   companyUser: IAuthDoc,
   bookingId: string,
) => {
   const booking = await Booking.findById(bookingId);

   if (!booking) {
      throw new AppError(httpStatus.NOT_FOUND, t("booking.errors.notFound"));
   }

   if (booking.company.toString() !== companyUser._id.toString()) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("booking.errors.notBelongsToCompany"),
      );
   }

   if (!booking.assignedDriver) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.noDriverAssigned"),
      );
   }

   if (
      booking.bookingStatus === BookingStatus.CANCELLED ||
      booking.bookingStatus === BookingStatus.COMPLETED ||
      booking.bookingStatus === BookingStatus.APPROACHING_PICKUP ||
      booking.bookingStatus === BookingStatus.AT_PICKUP ||
      booking.bookingStatus === BookingStatus.IN_TRANSIT ||
      booking.bookingStatus === BookingStatus.AT_DESTINATION ||
      booking.bookingStatus === BookingStatus.RETURN_TRIP
   ) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.cannotUnassignInStatus", {
            status: translateBookingStatus(booking.bookingStatus),
         }),
      );
   }

   const previousDriverId = booking.assignedDriver;
   booking.assignedDriver = undefined;
   booking.bookingStatus = BookingStatus.NEW;

   await booking.save();

   // Notify the previously assigned driver
   try {
      getIO()
         .to(`user_room_${previousDriverId}`)
         .emit("driver_unassigned", booking);
   } catch (error) {
      console.error("Socket error on driver unassignment:", error);
   }

   return booking;
};

const assignBookingToSelf = async (driverUser: IAuthDoc, bookingId: string) => {
   const booking = await validateBookingForAssignment(bookingId);

   const driverProfile = await Driver.findOne({
      user: driverUser._id,
   });

   if (!driverProfile) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("booking.errors.driverProfileNotFound"),
      );
   }

   if (driverProfile.company.toString() !== booking.company.toString()) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("booking.errors.notBelongsToCompany"),
      );
   }

   const conflictExists = await Booking.exists({
      assignedDriver: driverUser._id,
      rideDate: booking.rideDate,
      desiredArrivalTime: booking.desiredArrivalTime,
      bookingStatus: BookingStatus.ASSIGNED,
   });

   if (conflictExists) {
      throw new AppError(
         httpStatus.CONFLICT,
         t("booking.errors.selfScheduleConflict"),
      );
   }

   booking.assignedDriver = driverUser._id;
   booking.bookingStatus = BookingStatus.ASSIGNED;

   await booking.save();

   // Notify the driver in real-time (if needed, though they assigned it themselves)
   try {
      getIO()
         .to(`user_room_${driverUser._id}`)
         .emit("driver_assigned", booking);
   } catch (error) {
      console.error("Socket error on self assignment:", error);
   }

   return booking;
};

const rejectAssignment = async (driverUser: IAuthDoc, bookingId: string) => {
   const booking = await Booking.findById(bookingId);

   if (!booking) {
      throw new AppError(httpStatus.NOT_FOUND, t("booking.errors.notFound"));
   }

   if (booking.bookingStatus !== BookingStatus.ASSIGNED) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.cannotRejectInStatus", {
            status: translateBookingStatus(booking.bookingStatus),
         }),
      );
   }

   const driverProfile = await Driver.findOne({
      user: driverUser._id,
   });

   if (!driverProfile) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("booking.errors.driverProfileNotFound"),
      );
   }

   if (driverProfile.company.toString() !== booking.company.toString()) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("booking.errors.notBelongsToCompany"),
      );
   }

   if (booking.assignedDriver?.toString() !== driverUser._id.toString()) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("booking.errors.notAssignedToYou"),
      );
   }

   // Reject assignment
   booking.assignedDriver = undefined;
   booking.bookingStatus = BookingStatus.NEW;

   await booking.save();

   // Notify the company in real-time that driver rejected
   try {
      getIO()
         .to(`company_room_${booking.company}`)
         .emit("booking_rejected", booking);
   } catch (error) {
      console.error("Socket error on booking rejection:", error);
   }

   return booking;
};

const acceptAssignment = async (driverUser: IAuthDoc, bookingId: string) => {
   const booking = await Booking.findById(bookingId);

   if (!booking) {
      throw new AppError(httpStatus.NOT_FOUND, t("booking.errors.notFound"));
   }

   if (booking.bookingStatus !== BookingStatus.ASSIGNED) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.cannotAcceptInStatus", {
            status: translateBookingStatus(booking.bookingStatus),
         }),
      );
   }

   const driverProfile = await Driver.findOne({
      user: driverUser._id,
   });

   if (!driverProfile) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("booking.errors.driverProfileNotFound"),
      );
   }

   if (driverProfile.company.toString() !== booking.company.toString()) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("booking.errors.notBelongsToCompany"),
      );
   }

   if (booking.assignedDriver?.toString() !== driverUser._id.toString()) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("booking.errors.notAssignedToYou"),
      );
   }

   // Accept assignment
   booking.bookingStatus = BookingStatus.ACCEPTED;

   await booking.save();

   // Notify the company in real-time that driver accepted
   try {
      getIO()
         .to(`company_room_${booking.company}`)
         .emit("booking_accepted", booking);
   } catch (error) {
      console.error("Socket error on booking acceptance:", error);
   }

   return booking;
};

const cancelRideByDriver = async (driverUser: IAuthDoc, bookingId: string, cancelReason: string) => {
   const booking = await Booking.findById(bookingId);

   if (!booking) {
      throw new AppError(httpStatus.NOT_FOUND, t("booking.errors.notFound"));
   }

   const cancellableStatuses = [
      BookingStatus.ASSIGNED, 
      BookingStatus.ACCEPTED, 
      BookingStatus.APPROACHING_PICKUP, 
      BookingStatus.AT_PICKUP, 
      BookingStatus.IN_TRANSIT,
      BookingStatus.WAITING
   ];

   if (!cancellableStatuses.includes(booking.bookingStatus as any)) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.cannotCancelInStatus", {
            status: translateBookingStatus(booking.bookingStatus),
         }),
      );
   }

   const driverProfile = await Driver.findOne({
      user: driverUser._id,
   });

   if (!driverProfile) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("booking.errors.driverProfileNotFound"),
      );
   }

   if (booking.assignedDriver?.toString() !== driverUser._id.toString()) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("booking.errors.notAssignedToYou"),
      );
   }

   if (!cancelReason) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.cancelReasonRequired"),
      );
   }

   booking.bookingStatus = BookingStatus.CANCELLED;
   booking.cancelReason = cancelReason;

   const session = await mongoose.startSession();
   try {
      session.startTransaction();

      await booking.save({ session });

      await TrackingState.findOneAndUpdate(
         { booking: booking._id },
         { $set: { running: false } },
         { session }
      );

      await session.commitTransaction();
   } catch (error) {
      await session.abortTransaction();
      throw error;
   } finally {
      await session.endSession();
   }

   // Notify the company in real-time that driver cancelled
   try {
      getIO()
         .to(`company_room_${booking.company}`)
         .emit("booking_cancelled", booking);
   } catch (error) {
      console.error("Socket error on booking cancellation:", error);
   }

   return booking;
};

// Update Status (State Machine transition validation)
const updateBookingStatus = async (
   user: IAuthDoc,
   bookingId: string,
   status: string,
) => {
   const query: Record<string, any> = { _id: bookingId };

   // Defensive checks
   if (user.role === AuthRole.DRIVER) {
      query.assignedDriver = user._id;
   } else if (user.role === AuthRole.COMPANY) {
      query.company = user._id;
   }

   const booking = await Booking.findOne(query);
   if (!booking)
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("booking.errors.notFoundOrUnauthorized"),
      );

   const current = booking.bookingStatus;
   const next = status as (typeof BookingStatus)[keyof typeof BookingStatus];

   // Guarding State Transitions
   if (current === BookingStatus.COMPLETED) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.completedCannotUpdate"),
      );
   }
   if (current === BookingStatus.CANCELLED) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.cancelledCannotReactivate"),
      );
   }

   // Disallow illegal state jumps
   if (next === BookingStatus.COMPLETED && current === BookingStatus.NEW) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.mustBeAssignedBeforeCompleted"),
      );
   }

   booking.bookingStatus = next as any;
   await booking.save();

   return booking;
};

// ** Do payment for the booking:
const payForBookingByID = async (
   bookingId: string,
   payload: TPayForBookingByID,
) => {
   const { paymentMethod: paymentMethodFromUser, referenceNumber } = payload;

   // ?? check existing booking :
   const existingBooking = await PrivateBooking.findOne({
      _id: bookingId,
   });

   if (!existingBooking) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("booking.errors.notFoundById"),
      );
   }

   // ?? Check booking status :
   if (existingBooking.bookingStatus !== BookingStatus.NEW) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("booking.errors.paymentOnlyForNewBooking", {
            status: translateBookingStatus(existingBooking.bookingStatus),
         }),
      );
   }

   // ?? Check is booking payment status already paid:
   if (existingBooking.paymentStatus === BookingPaymentStatus.PAID) {
      throw new AppError(
         httpStatus.CONFLICT,
         t("booking.errors.alreadyPaid"),
      );
   }

   if (
      existingBooking.paymentStatus === BookingPaymentStatus.PAYMENT_SUBMITTED
   ) {
      const message =
         existingBooking.paymentMethod === PaymentMethod.BANK_TRANSFER
            ? t("booking.errors.paymentReferenceAlreadySubmitted")
            : existingBooking.paymentMethod === PaymentMethod.CASH
              ? t("booking.errors.cashPaymentAlreadySubmitted")
              : t("booking.errors.paymentAlreadySubmitted");

      throw new AppError(httpStatus.CONFLICT, message);
   }

   if (paymentMethodFromUser === "BANK_TRANSFER" && !referenceNumber) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("booking.errors.referenceNumberRequired"),
      );
   }

   const session = await mongoose.startSession();

   try {
      session.startTransaction();

      const payload: Record<string, unknown> = {
         paymentMethod: paymentMethodFromUser,
         paymentStatus: BookingPaymentStatus.PAYMENT_SUBMITTED,
      };

      if (paymentMethodFromUser === "BANK_TRANSFER") {
         payload["paymentReference"] = referenceNumber;
      }

      const updatedBooking = await PrivateBooking.findOneAndUpdate(
         {
            _id: bookingId,
         },
         payload,
         {
            new: true,
            session,
         },
      );

      if (!updatedBooking) {
         throw new AppError(
            httpStatus.BAD_REQUEST,
            t("booking.errors.updateBookingFailed"),
         );
      }

      const [transaction] = await Transaction.create(
         [
            {
               booking: updatedBooking?._id,
               amount: updatedBooking?.estimatedFixedPrice,
               gateway: paymentMethodFromUser === "CASH" ? "cash" : "manual",
               gatewayTransactionId: referenceNumber?.trim(),
               status: TransactionStatus.PENDING,
            },
         ],
         { session },
      );

      if (!transaction) {
         throw new AppError(
            httpStatus.BAD_REQUEST,
            t("booking.errors.updateTransactionFailed"),
         );
      }

      await session.commitTransaction();
      await session.endSession();
      return { transaction, updatedBooking };
   } catch (error) {
      await session.abortTransaction();
      await session.endSession();
      throw error;
   }
};

// ** Verify Payment Reference By Company **
const verifyPayment = async (
   user: IAuthDoc,
   bookingId: string,
   referenceNumber: string,
) => {
   // ?? Check booking exists ?:
   const privateBooking = await PrivateBooking.findOne({
      _id: bookingId,
   });

   if (!privateBooking) {
      throw new AppError(httpStatus.NOT_FOUND, t("booking.errors.notFound"));
   }

   if (privateBooking.company?.toString() !== user?._id?.toString()) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("booking.errors.notBelongsToCompany"),
      );
   }

   // ?? Check booking status :
   if (privateBooking.bookingStatus !== BookingStatus.NEW) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.verifyPaymentOnlyNewBooking", {
            status: translateBookingStatus(privateBooking.bookingStatus),
         }),
      );
   }

   // ??
   if (privateBooking.paymentMethod === PaymentMethod.CASH) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.cashVerifiedByDriver"),
      );
   }

   // ?? Check is booking payment status already paid:
   if (
      privateBooking.paymentStatus !== BookingPaymentStatus.PAYMENT_SUBMITTED
   ) {
      throw new AppError(
         httpStatus.CONFLICT,
         t("booking.errors.onlySubmittedPaymentCanBeVerified", {
            status: translatePaymentStatus(privateBooking.paymentStatus),
         }),
      );
   }
   const isMatched =
      privateBooking.paymentReference?.trim().toUpperCase() ===
      referenceNumber.trim().toUpperCase();

   const currentStatus = isMatched
      ? BookingPaymentStatus.PAID
      : BookingPaymentStatus.FAILED;

   const tranStatus = isMatched
      ? TransactionStatus.SUCCESS
      : TransactionStatus.FAILED;

   const session = await mongoose.startSession();

   try {
      session.startTransaction();

      const updatedBooking = await PrivateBooking.findOneAndUpdate(
         {
            _id: bookingId,
         },
         {
            paymentStatus: currentStatus,
         },
         {
            new: true,
            session,
         },
      );

      if (!updatedBooking) {
         throw new AppError(
            httpStatus.BAD_REQUEST,
            t("booking.errors.updateBookingFailed"),
         );
      }

      const transaction = await Transaction.findOneAndUpdate(
         {
            booking: updatedBooking?._id,
            status: TransactionStatus.PENDING,
         },
         {
            verifiedBy: user?._id,
            status: tranStatus,
         },
         {
            sort: { createdAt: -1 },
            new: true,
            session,
         },
      );

      if (!transaction) {
         throw new AppError(
            httpStatus.BAD_REQUEST,
            t("booking.errors.updateTransactionFailed"),
         );
      }

      await session.commitTransaction();
      await session.endSession();
      return { transaction, updatedBooking };
   } catch (error) {
      await session.abortTransaction();
      await session.endSession();
      throw error;
   }
};

// ** CASH receive

const cashReceiveForBookingByID = async (
   driverUser: IAuthDoc,
   bookingId: string,
) => {
   // ?? Check
   const booking = await PrivateBooking.findById(bookingId);
   if (!booking) {
      throw new AppError(httpStatus.NOT_FOUND, t("booking.errors.notFound"));
   }

   // 1. Is driver assigned ?:
   const driverProfile = await Driver.findOne({ user: driverUser._id });
   if (!driverProfile) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("booking.errors.driverProfileNotFound"),
      );
   }

   if (booking.assignedDriver?.toString() !== driverUser._id.toString()) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("booking.errors.accessDeniedNotAssignedToYou"),
      );
   }

   // 2. Booking Status checking:
   if (booking.bookingStatus !== BookingStatus.ASSIGNED) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.cashReceiveOnlyWhenAssigned", {
            status: translateBookingStatus(BookingStatus.ASSIGNED),
         }),
      );
   }

   if (booking.paymentMethod !== PaymentMethod.CASH) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.cashReceiveWrongMethod", {
            method: translatePaymentMethod(booking.paymentMethod),
         }),
      );
   }

   const session = await mongoose.startSession();

   try {
      session.startTransaction();

      booking.paymentStatus = BookingPaymentStatus.PAID;

      const updatedBooking = await booking.save({
         session,
         validateBeforeSave: true,
      });

      if (!updatedBooking) {
         throw new AppError(
            httpStatus.BAD_REQUEST,
            t("booking.errors.updatePaymentStatusFailed"),
         );
      }

      const payment = await Transaction.findOneAndUpdate(
         {
            booking: updatedBooking?._id,
            status: TransactionStatus.PENDING,
         },
         {
            $set: {
               status: TransactionStatus.SUCCESS,
            },
         },
         {
            sort: { createdAt: -1 },
            returnDocument: "after",
            session,
         },
      );

      if (!updatedBooking) {
         throw new AppError(
            httpStatus.BAD_REQUEST,
            t("booking.errors.updateTransactionInfoFailed"),
         );
      }

      await session.commitTransaction();
   } catch (error) {
      await session.abortTransaction();
      throw error;
   } finally {
      await session.endSession();
   }
};

// ** Start Booking Live Tracking**
const updateBookingStatusByDriver = async (
   driverUser: IAuthDoc,
   bookingId: string,
   status: string,
   driverCoords: { longitude: number; latitude: number },
) => {
   const { longitude: driverLng, latitude: driverLat } = driverCoords;

   if (driverLat < -90 || driverLat > 90 || driverLng < -180 || driverLng > 180) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.invalidCoordinates"),
      );
   }

   if (!BookingStatusValues.includes(status as any)) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.invalidStatus"),
      );
   }

   const booking = await Booking.findById(bookingId);
   if (!booking) {
      throw new AppError(httpStatus.NOT_FOUND, t("booking.errors.notFound"));
   }

   // 1. Is driver assigned ?:
   const driverProfile = await Driver.findOne({ user: driverUser._id });
   if (!driverProfile) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("booking.errors.driverProfileNotFound"),
      );
   }

   if (booking.assignedDriver?.toString() !== driverUser._id.toString()) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("booking.errors.accessDeniedNotAssignedToYou"),
      );
   }

   // 2. Booking Status checking (Strict sequential transition):
   const validNextStatus: Record<string, string[]> = {
      [BookingStatus.ASSIGNED]: [BookingStatus.ACCEPTED, BookingStatus.APPROACHING_PICKUP, BookingStatus.CANCELLED],
      [BookingStatus.ACCEPTED]: [BookingStatus.APPROACHING_PICKUP, BookingStatus.CANCELLED],
      [BookingStatus.APPROACHING_PICKUP]: [BookingStatus.AT_PICKUP, BookingStatus.CANCELLED],
      [BookingStatus.AT_PICKUP]: [BookingStatus.IN_TRANSIT, BookingStatus.CANCELLED],
      [BookingStatus.IN_TRANSIT]: [BookingStatus.AT_DESTINATION, BookingStatus.CANCELLED],
      [BookingStatus.AT_DESTINATION]: [BookingStatus.RETURN_TRIP, BookingStatus.COMPLETED],
      [BookingStatus.WAITING]: [BookingStatus.RETURN_TRIP, BookingStatus.CANCELLED],
      [BookingStatus.RETURN_TRIP]: [BookingStatus.COMPLETED],
   };

   const allowedTransitions = validNextStatus[booking.bookingStatus as string] || [];
   if (!allowedTransitions.includes(status)) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.invalidStatusTransition", {
            from: translateBookingStatus(booking.bookingStatus),
            to: translateBookingStatus(status),
         }),
      );
   }


   // Only enforce payment checks when trying to complete the ride
   if (status === BookingStatus.COMPLETED && booking.bookingType === "private") {
      const privateBooking = await PrivateBooking.findOne({
         _id: booking?._id,
      });

      if (
         privateBooking?.paymentMethod === PaymentMethod.CASH &&
         privateBooking.paymentStatus !== BookingPaymentStatus.PAID
      ) {
         throw new AppError(
            httpStatus.BAD_REQUEST,
            t("booking.errors.cashPendingBeforeComplete"),
         );
      }
   }

   // 3. Distance calculation & Geofencing target logic
   let targetLng = 0;
   let targetLat = 0;

   if (status === BookingStatus.AT_PICKUP || (status === BookingStatus.COMPLETED && booking.tripIntent === "ROUND_TRIP")) {
      // For picking up, or returning to pickup on a round trip
      [targetLng, targetLat] = booking.pickupLocation.coordinates;
   } else if (status === BookingStatus.AT_DESTINATION || (status === BookingStatus.COMPLETED && booking.tripIntent !== "ROUND_TRIP")) {
      // For dropping off
      [targetLng, targetLat] = booking.destinationLocation.coordinates;
   } else {
      // Default to pickup location for arbitrary distance checks during transit
      [targetLng, targetLat] = booking.pickupLocation.coordinates;
   }

   const distanceInKm = calculateDistance(
      driverLng,
      driverLat,
      targetLng,
      targetLat,
   );
   const distanceInMeters = distanceInKm * 1000;

   // Check if distance is <= 100m for arrival statuses
   if ((status === BookingStatus.AT_PICKUP || status === BookingStatus.AT_DESTINATION || status === BookingStatus.COMPLETED) && distanceInMeters > 100) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("booking.errors.mustBeNearTargetToSetStatus", {
            distance: Math.round(distanceInMeters),
         }),
      );
   }

   const session = await mongoose.startSession();
   try {
      session.startTransaction();

      booking.bookingStatus = status as any;
      if (status === BookingStatus.COMPLETED) {
          booking.completedAt = new Date();
      }
      const updatedBooking = await booking.save({ session });

      const coordinatesStringArray =
         booking.pickupLocation.coordinates.map(String);

      const isEnded = status === BookingStatus.COMPLETED || status === BookingStatus.CANCELLED;
      
      const tracking = await TrackingState.findOneAndUpdate(
         { booking: booking._id },
         {
            $set: { running: !isEnded },
            $setOnInsert: {
               address: booking.pickupAddress,
               addressLocation: {
                  type: "Point",
                  coordinates: coordinatesStringArray,
               },
               progress: 0.0,
            }
         },
         { returnDocument: "after", upsert: true, session },
      );

      await session.commitTransaction();

      try {
         getIO().to(`booking_room_${bookingId}`).emit("ride-status-changed", {
            bookingId,
            status: updatedBooking.bookingStatus,
            tracking: tracking,
         });
      } catch (error) {
         console.error("Socket error on status update:", error);
      }

      return { booking: updatedBooking, tracking };
   } catch (error) {
      await session.abortTransaction();
      throw error;
   } finally {
      await session.endSession();
   }
};

const getBookingByIdPublic = async (bookingId: string) => {
   const booking = await Booking.findById(bookingId).lean();
   if (!booking) {
      throw new AppError(httpStatus.NOT_FOUND, t("booking.errors.notFound"));
   }
   return booking;
};

export const BookingServices = {
   createGkbBooking,
   createPrivateBooking,
   getBookingsFromDB,
   payForBookingByID,
   verifyPayment,
   assignDriverByCompany,
   assignBookingToSelf,
   acceptAssignment,
   rejectAssignment,
   cancelRideByDriver,
   cashReceiveForBookingByID,
   updateBookingStatusByDriver,
   getBookingByIdPublic,
   unassignDriverByCompany,
};
