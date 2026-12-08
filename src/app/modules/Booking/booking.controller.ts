import httpStatus from "http-status";
import { catchAsync, getUserFromRequest, sendResponse } from "../../utils";
import { BookingServices } from "./booking.services";
import type {
   TAssignDriverByCompanyPayloadType,
   TGetAllBookingQuery,
   TGkvBookingPayloadType,
   TPrivateBookingPayloadType,
   TVerifyPayment,
} from "./booking.validation";
import type { TMulterFile } from "../../types/multer.types";
import { notifyRideStatusChanged } from "../../configs/socket";
import { getCurrentLocale, t } from "../../locale";

const createGkbBooking = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   console.log(req.files);
   const files = req.files as TMulterFile[];
   const payload = req.body as TGkvBookingPayloadType;

   const result = await BookingServices.createGkbBooking(payload, files);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.CREATED,
      message: t("booking.success.created", undefined, locale),
      data: result,
   });
});

const createPrivateBooking = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const payload = req.body as TPrivateBookingPayloadType;

   const result = await BookingServices.createPrivateBooking(payload);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.CREATED,
      message: t("booking.success.created", undefined, locale),
      data: result,
   });
});
const getAllBookings = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await BookingServices.getBookingsFromDB(
      req.query as unknown as TGetAllBookingQuery,
   );

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("booking.success.retrievedAll", undefined, locale),
      meta: result.meta,
      data: result.data,
   });
});

const payForBookingByID = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const bookingId = req.params.id as string;
   const result = await BookingServices.payForBookingByID(bookingId, req.body);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("booking.success.paymentSubmitted", undefined, locale),
      data: result,
   });
});
const verifyPayment = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const bookingId = req.params.id as string;
   const { referenceNumber } = req.body as TVerifyPayment;
   const result = await BookingServices.verifyPayment(
      user,
      bookingId,
      referenceNumber,
   );

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("booking.success.paymentVerified", undefined, locale),
      data: result,
   });
});

const assignDriverByCompany = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const bookingId = req.params.id as string;
   const { driverId } = req.body as TAssignDriverByCompanyPayloadType;
   const result = await BookingServices.assignDriverByCompany(
      user,
      bookingId,
      driverId,
   );

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("booking.success.driverAssigned", undefined, locale),
      data: result,
   });
});

const unassignDriverByCompany = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const bookingId = req.params.id as string;
   const result = await BookingServices.unassignDriverByCompany(user, bookingId);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("booking.success.driverUnassigned", undefined, locale),
      data: result,
   });
});

const assignBookingToSelf = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const bookingId = req.params.id as string;
   const result = await BookingServices.assignBookingToSelf(user, bookingId);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("booking.success.driverAssigned", undefined, locale),
      data: result,
   });
});

const rejectTheAssignment = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const bookingId = req.params.id as string;
   const result = await BookingServices.rejectAssignment(user, bookingId);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("booking.success.assignmentRejected", undefined, locale),
      data: result,
   });
});

const acceptTheAssignment = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const bookingId = req.params.id as string;
   const result = await BookingServices.acceptAssignment(user, bookingId);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("booking.success.assignmentAccepted", undefined, locale),
      data: result,
   });
});

const cancelRideByDriver = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const bookingId = req.params.id as string;
   const { cancelReason } = req.body ?? {};
   const result = await BookingServices.cancelRideByDriver(user, bookingId, cancelReason);

   notifyRideStatusChanged(bookingId, result.bookingStatus);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("booking.success.rideCancelled", undefined, locale),
      data: result,
   });
});

const cashReceivedForBooking = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const bookingId = req.params.id as string;
   const result = await BookingServices.cashReceiveForBookingByID(
      user,
      bookingId,
   );
   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("booking.success.cashReceived", undefined, locale),
      data: result,
   });
});

const startBooking = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const bookingId = req.params.id as string;
   const { longitude, latitude, status } = req.body ?? {};

   const result = await BookingServices.updateBookingStatusByDriver(user, bookingId, status, {
      longitude,
      latitude,
   });

   notifyRideStatusChanged(bookingId, result.booking.bookingStatus, result.tracking);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("booking.success.rideStarted", undefined, locale),
      data: result,
   });
});
const getBookingByIdPublic = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const bookingId = req.params.id as string;
   const result = await BookingServices.getBookingByIdPublic(bookingId);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("booking.success.retrieved", undefined, locale),
      data: result,
   });
});

export const BookingController = {
   createGkbBooking,
   createPrivateBooking,
   getAllBookings,
   payForBookingByID,
   verifyPayment,
   assignDriverByCompany,
   assignBookingToSelf,
   acceptTheAssignment,
   rejectTheAssignment,
   cancelRideByDriver,
   startBooking,
   cashReceivedForBooking,
   getBookingByIdPublic,
   unassignDriverByCompany,
};
