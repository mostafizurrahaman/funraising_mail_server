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
   requiredEmail,
   requiredString,
} from "../../utils";
import z from "zod";
import { driverSortableFields } from "./driver.constant";
import { AuthStatus, AuthStatusValues } from "../Auth/auth.constant";

const createSchema = z.object({
   body: z.object({
      name: requiredString(() => t("validation.fields.name")),
      email: requiredEmail(() => t("validation.fields.email")),
      password: requiredString(() => t("validation.fields.password")),
      phone: requiredString(() => t("validation.fields.phone")).regex(
         GERMANY_PHONE_NUMBER_REGEX,
         {
            error: () => t("validation.driver.phoneMustBeGerman"),
         },
      ),
      vehicleDetails: requiredString(
         () => t("validation.fields.vehicleDetails"),
      ),
   }),
});

const getAllDrivers = z.object({
   query: z.object({
      page: optionalNumber(() => t("validation.fields.page")).default(1),
      limit: optionalNumber(() => t("validation.fields.limit")).default(10),
      searchTerm: optionalString(() => t("validation.fields.searchTerm")),
      sortBy: optionalEnumString(
         driverSortableFields,
         () => t("validation.fields.sortBy"),
      ),
      sortOrder: optionalEnumString(
         sortingOrderValues,
         () => t("validation.fields.sortOrder"),
      ),
      status: optionalEnumString(
         AuthStatusValues,
         () => t("validation.fields.status"),
      ),
      fromDate: optionalDate(() => t("validation.fields.fromDate")),
      toDate: optionalDate(() => t("validation.fields.toDate")),
   }),
});

const setNewPassword = z.object({
   params: z.object({
      driverId: requiredString(() => t("validation.fields.driverId")),
   }),
   body: z.object({
      newPassword: requiredString(() => t("validation.fields.newPassword")),
   }),
});

const updateStatusSchema = z.object({
   params: z.object({
      driverId: requiredString(() => t("validation.fields.driverId")),
   }),
   body: z.object({
      status: enumString(
         [AuthStatus.ACTIVE, AuthStatus.BLOCKED, AuthStatus.REJECTED],
         () => t("validation.fields.status"),
      ),
   }),
});
const driverDeleteByIDSchema = z.object({
   params: z.object({
      driverId: requiredString(() => t("validation.fields.driverId")),
   }),
});

export const DriverValidationSchema = {
   createSchema,
   getAllDrivers,
   setNewPassword,
   updateStatusSchema,
   driverDeleteByIDSchema,
};

export type TCreateDriverPayload = z.infer<typeof createSchema.shape.body>;
export type TGetAllDriverQuery = z.infer<typeof getAllDrivers.shape.query>;
export type TSetNewPasswordPayloadType = z.infer<
   typeof setNewPassword.shape.body
>;
export type TUpdateStatusPayloadType = z.infer<
   typeof updateStatusSchema.shape.body
>;
export type TDriverDeleteByIdType = z.infer<
   typeof driverDeleteByIDSchema.shape.params
>;

// 3232323 (company password)
// 1234567 (admin password)
// from company what we set.
