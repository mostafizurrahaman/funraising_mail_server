import { t } from "../../locale";
import {
   GERMANY_PHONE_NUMBER_REGEX,
   sortingOrderValues,
} from "../../constants";
import {
   enumString,
   optionalDate,
   optionalEnumString,
   optionalNumber,
   optionalString,
   requiredMongooseId,
   requiredString,
} from "../../utils";
import z from "zod";
import {
   BookingPaymentStatusValues,
   BookingStatusValues,
   BookingTypeValues,
   PaymentMethod,
   PrescriptionReasonValues,
   VehicleTypeValues,
} from "./booking.constant";

const timeRegex = /^(0[0-9]|1[0-9]|2[0-3]):[0-5][0-9]$/;

const baseBookingValidation = {
   patientName: requiredString(() => t("validation.fields.patientName"))
      .min(3, { error: () => t("validation.booking.patientNameMin3") })
      .max(200, { error: () => t("validation.booking.patientNameMax200") }),
   email: optionalString(() => t("validation.fields.email")).refine(
      (val) => !val || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val),
      { error: () => t("validation.booking.invalidEmailFormat") },
   ),
   phone: requiredString(() => t("validation.fields.phoneNumber")).regex(
      GERMANY_PHONE_NUMBER_REGEX,
      {
         error: () => t("validation.booking.phoneMustBeGerman"),
      },
   ),
   pickupAddress: requiredString(() => t("validation.fields.pickupAddress")),
   pickupPostalCode: optionalString(
      () => t("validation.fields.pickupPostalCode"),
   ),
   pickupLongitude: z.coerce
      .number({ error: () => t("validation.booking.pickupLongitudeRequired") })
      .min(-180, { error: () => t("validation.geo.longitudeBetween") })
      .max(180, { error: () => t("validation.geo.longitudeBetween") }),
   pickupLatitude: z.coerce
      .number({ error: () => t("validation.booking.pickupLatitudeRequired") })
      .min(-90, { error: () => t("validation.geo.latitudeBetween") })
      .max(90, { error: () => t("validation.geo.latitudeBetween") }),
   destinationAddress: requiredString(
      () => t("validation.fields.destinationAddress"),
   ),
   destinationPostalCode: optionalString(
      () => t("validation.fields.destinationPostalCode"),
   ),
   destinationLongitude: z.coerce
      .number({
         error: () => t("validation.booking.destinationLongitudeRequired"),
      })
      .min(-180, { error: () => t("validation.geo.longitudeBetween") })
      .max(180, { error: () => t("validation.geo.longitudeBetween") }),
   destinationLatitude: z.coerce
      .number({
         error: () => t("validation.booking.destinationLatitudeRequired"),
      })
      .min(-90, { error: () => t("validation.geo.latitudeBetween") })
      .max(90, { error: () => t("validation.geo.latitudeBetween") }),
   rideDate: z
      .preprocess(
         (val) => (val === undefined || val === null ? val : String(val)),
         z.string({ error: () => t("validation.booking.rideDateRequired") }),
      )
      .refine(
         (val) => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const inputDate = new Date(val);
            return inputDate >= today;
         },
         { error: () => t("validation.booking.rideDateNotPast") },
      ),
   desiredArrivalTime: requiredString(
      () => t("validation.fields.desiredArrivalTime"),
   ).regex(timeRegex, {
      error: () => t("validation.booking.desiredArrivalTimeFormat"),
   }),
   tripIntent: enumString(
      ["ONE_WAY", "ROUND_TRIP"],
      () => t("validation.fields.tripIntent"),
   ),
   notes: z
      .string()
      .max(500, {
         error: () => t("validation.booking.notesMax500"),
      })
      .optional(),
   companyId: requiredMongooseId(() => t("validation.fields.companyId")),
};

const gkvBookingCreateSchema = z.object({
   body: z
      .object({
         ...baseBookingValidation,
         insuranceName: requiredString(
            () => t("validation.fields.insuranceName"),
         ),
         insuranceNumber: requiredString(
            () => t("validation.fields.insuranceNumber"),
         ),
         vehicleType: enumString(
            VehicleTypeValues,
            () => t("validation.fields.vehicleType"),
         ),
         prescriptionReason: enumString(
            PrescriptionReasonValues,
            () => t("validation.fields.prescriptionReason"),
         ),
      })
      .superRefine((data, ctx) => {
         // If the coordinates are identical, it is an invalid route
         if (
            data.pickupLongitude === data.destinationLongitude &&
            data.pickupLatitude === data.destinationLatitude
         ) {
            ctx.addIssue({
               code: z.ZodIssueCode.custom,
               message: t("validation.booking.samePickupAndDestination"),
               path: ["destinationAddress"],
            });
         }
      }),
});

const privateBookingCreateSchema = z.object({
   body: z
      .object({
         ...baseBookingValidation,
         bookingCharges: z
            .array(
               requiredMongooseId(
                  () => t("validation.fields.bookingSurchargesId"),
               ),
               {
                  error: () => t("validation.booking.bookingSurchargesRequired"),
               },
            )
            .optional(),
      })
      .superRefine((data, ctx) => {
         // If the coordinates are identical, it is an invalid route
         if (
            data.pickupLongitude === data.destinationLongitude &&
            data.pickupLatitude === data.destinationLatitude
         ) {
            ctx.addIssue({
               code: z.ZodIssueCode.custom,
               message: t("validation.booking.samePickupAndDestination"),
               path: ["destinationAddress"],
            });
         }
      }),
});

const getAllBookingFromDB = z.object({
   query: z.object({
      page: optionalNumber(() => t("validation.fields.page")),
      limit: optionalNumber(() => t("validation.fields.limit")),
      searchTerm: optionalString(() => t("validation.fields.searchTerm")),
      bookingStatus: optionalEnumString(
         BookingStatusValues,
         () => t("validation.fields.bookingStatus"),
      ),
      bookingNumber: optionalString(() => t("validation.fields.bookingNumber")),
      bookingId: requiredMongooseId(
         () => t("validation.fields.bookingId"),
      ).optional(),
      paymentStatus: optionalEnumString(
         BookingPaymentStatusValues,
         () => t("validation.fields.paymentStatus"),
      ),
      bookingType: optionalEnumString(
         BookingTypeValues,
         () => t("validation.fields.bookingType"),
      ),
      sortBy: optionalEnumString(
         [
            "createdAt",
            "updatedAt",
            "bookingNumber",
            "estimatedDistance",
            "estimatedFixedPrice",
            "estimatedRidingTime",
         ],
         () => t("validation.fields.sortBy"),
      ),
      companyId: requiredMongooseId(
         () => t("validation.fields.companyId"),
      ).optional(),
      assignedDriverId: requiredMongooseId(
         () => t("validation.fields.assignedDriverId"),
      ).optional(),
      sortOrder: optionalEnumString(
         sortingOrderValues,
         () => t("validation.fields.sortOrder"),
      ),
      fromDate: optionalDate(() => t("validation.fields.fromDate")),
      toDate: optionalDate(() => t("validation.fields.toDate")),
   }),
});

const verifyPayment = z.object({
   params: z.object({
      id: requiredMongooseId(() => t("validation.fields.bookingId")),
   }),
   body: z.object({
      referenceNumber: requiredString(
         () => t("validation.fields.referenceNumber"),
      ).trim(),
   }),
});
const payForPrivateBooking = z.object({
   params: z.object({
      id: requiredMongooseId(() => t("validation.fields.bookingId")),
   }),
   body: z
      .object({
         paymentMethod: enumString(
            [PaymentMethod.BANK_TRANSFER, PaymentMethod.CASH],
            () => t("validation.fields.paymentMethod"),
         ),
         referenceNumber: optionalString(
            () => t("validation.fields.referenceNumber"),
         ),
      })
      .superRefine((data, ctx) => {
         if (
            data.paymentMethod === "BANK_TRANSFER" &&
            (!data.referenceNumber || data.referenceNumber?.trim() === "")
         ) {
            ctx.addIssue({
               code: "custom",
               path: ["referenceNumber"],
               message: t("validation.booking.referenceRequiredForBankTransfer"),
            });
         }
      }),
});

const assignDriverByCompanySchema = z.object({
   params: z.object({
      id: requiredMongooseId(() => t("validation.fields.bookingId")),
   }),
   body: z.object({
      driverId: requiredString(() => t("validation.fields.driverId")),
   }),
});
const assignDriverBySelfSchema = z.object({
   params: z.object({
      id: requiredMongooseId(() => t("validation.fields.bookingId")),
   }),
});
const rejectBookingByIDSchema = z.object({
   params: z.object({
      id: requiredMongooseId(() => t("validation.fields.bookingId")),
   }),
});

const cancelRideByDriverSchema = z.object({
   params: z.object({
      id: requiredMongooseId(() => t("validation.fields.bookingId")),
   }),
   body: z.object({
      cancelReason: requiredString(() => t("validation.fields.cancelReason")),
   }),
});

const cashReceiveForBookingByIDSchema = z.object({
   params: z.object({
      id: requiredMongooseId(() => t("validation.fields.bookingId")),
   }),
});

const startBookingSchema = z.object({
   params: z.object({
      id: requiredMongooseId(() => t("validation.fields.bookingId")),
   }),
   body: z.object({
      status: requiredString(() => t("validation.fields.status")),
      longitude: z.coerce
         .number({
            error: () => t("validation.booking.driverLongitudeRequired"),
         })
         .min(-180, { error: () => t("validation.geo.longitudeBetween") })
         .max(180, { error: () => t("validation.geo.longitudeBetween") }),
      latitude: z.coerce
         .number({
            error: () => t("validation.booking.driverLatitudeRequired"),
         })
         .min(-90, { error: () => t("validation.geo.latitudeBetween") })
         .max(90, { error: () => t("validation.geo.latitudeBetween") }),
   }),
});

export const BookingValidationSchema = {
   gkvBookingCreateSchema,
   privateBookingCreateSchema,
   getAllBookingFromDB,
   payForPrivateBooking,
   verifyPayment,
   assignDriverByCompanySchema,
   assignDriverBySelfSchema,
   rejectBookingByIDSchema,
   cancelRideByDriverSchema,
   startBookingSchema,
   cashReceiveForBookingByIDSchema,
};

export type TGkvBookingPayloadType = z.infer<
   typeof gkvBookingCreateSchema.shape.body
>;
export type TPrivateBookingPayloadType = z.infer<
   typeof privateBookingCreateSchema.shape.body
>;
export type TGetAllBookingQuery = z.infer<
   typeof getAllBookingFromDB.shape.query
>;
export type TPayForBookingByID = z.infer<
   typeof payForPrivateBooking.shape.body
>;
export type TVerifyPayment = z.infer<typeof verifyPayment.shape.body>;

export type TAssignDriverByCompanyPayloadType = z.infer<
   typeof assignDriverByCompanySchema.shape.body
>;

export type TStartBookingPayloadType = z.infer<
   typeof startBookingSchema.shape.body
>;
