import { z } from "zod";
import { t } from "../../locale";

const createGlobalSurchargeZodSchema = z.object({
   body: z.object({
      label: z.string({
         error: () => t("validation.globalSurcharge.labelRequired"),
      }),
   }),
});

const updateGlobalSurchargeZodSchema = z.object({
   body: z.object({
      label: z
         .string({
            error: () => t("validation.globalSurcharge.labelRequired"),
         })
         .optional(),
   }),
});

export type TCreateGlobalSurchargePayload = z.infer<
   typeof createGlobalSurchargeZodSchema
>["body"];
export type TUpdateGlobalSurchargePayload = z.infer<
   typeof updateGlobalSurchargeZodSchema
>["body"];

export const GlobalSurchargeValidation = {
   createGlobalSurchargeZodSchema,
   updateGlobalSurchargeZodSchema,
};
