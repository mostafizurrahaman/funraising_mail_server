import { t } from "../../locale";
import {
   enumString,
   optionalDate,
   optionalEnumString,
   optionalNumber,
   optionalString,
   requiredString,
} from "../../utils";
import z from "zod";
import {
   AuthRoleValues,
   AuthStatus,
   AuthStatusValues,
   sortableFields,
} from "../Auth/auth.constant";
import { sortingOrderValues } from "../../constants";

const getAllUserSchema = z.object({
   query: z.object({
      page: optionalNumber(() => t("validation.fields.page")),
      limit: optionalNumber(() => t("validation.fields.limit")),
      searchTerm: optionalString(() => t("validation.fields.searchTerm")),
      status: optionalEnumString(
         AuthStatusValues,
         () => t("validation.fields.status"),
      ),
      role: optionalEnumString(
         AuthRoleValues,
         () => t("validation.fields.role"),
      ),
      sortBy: optionalEnumString(
         sortableFields,
         () => t("validation.fields.sortBy"),
      ),
      sortOrder: optionalEnumString(
         sortingOrderValues,
         () => t("validation.fields.sortOrder"),
      ),
      postalCode: optionalDate(() => t("validation.fields.postalCode")),
      fromDate: optionalDate(() => t("validation.fields.fromDate")),
      toDate: optionalDate(() => t("validation.fields.toDate")),
   }),
});

const updateStatusSchema = z.object({
   params: z.object({
      userId: requiredString(() => t("validation.fields.userId")),
   }),
   body: z.object({
      status: enumString(
         [AuthStatus.ACTIVE, AuthStatus.BLOCKED, AuthStatus.REJECTED],
         () => t("validation.fields.status"),
      ),
   }),
});
const getCompanyByCompanyCode = z.object({
   params: z.object({
      companyCode: requiredString(() => t("validation.fields.companyCode")),
   }),
});

export const UserValidations = {
   getAllUserSchema,
   updateStatusSchema,
   getCompanyByCompanyCode,
};

export type TGetAllUserQueryType = z.infer<typeof getAllUserSchema.shape.query>;
export type TUpdateUserStatusPayloadType = z.infer<
   typeof updateStatusSchema.shape.body
>;
export type TGetCompanyByCompanyCode = z.infer<
   typeof getCompanyByCompanyCode.shape.params
>;
