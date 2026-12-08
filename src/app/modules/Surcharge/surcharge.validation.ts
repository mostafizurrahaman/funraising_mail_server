import { t } from "../../locale";
import {
   positiveNumber,
   requiredMongooseId,
   requiredString,
} from "../../utils";
import z from "zod";

const createSurchargeSchema = z.object({
   body: z.object({
      label: requiredString(() => t("validation.fields.surchargeLabel")),
      amount: positiveNumber(() => t("validation.fields.amount")),
   }),
});

const updateSurchargeSchema = z.object({
   params: z.object({
      id: requiredMongooseId(() => t("validation.fields.surchargeId")),
   }),
   body: z.object({
      label: requiredString(() => t("validation.fields.surchargeLabel")),
      amount: positiveNumber(() => t("validation.fields.amount")),
   }),
});
const deleteSurchargeSchema = z.object({
   params: z.object({
      id: requiredMongooseId(() => t("validation.fields.surchargeId")),
   }),
});

const getAllSurchargeByCompanyId = z.object({
   params: z.object({
      companyId: requiredMongooseId(() => t("validation.fields.companyId")),
   }),
});

export const SurchargeValidationSchema = {
   createSurchargeSchema,
   updateSurchargeSchema,
   deleteSurchargeSchema,
   getAllSurchargeByCompanyId,
};

export type TCreateSurchargePayload = z.infer<
   typeof createSurchargeSchema.shape.body
>;
export type TUpdateSurchargePayload = z.infer<
   typeof updateSurchargeSchema.shape.body
>;

export type TGetAllCompanySurchargesByCompanyId = z.infer<
   typeof getAllSurchargeByCompanyId.shape.params
>;
