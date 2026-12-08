import { t } from "../../locale";
import { positiveNumber } from "../../utils";
import z from "zod";

const updateOrCreateSchema = z.object({
   body: z.object({
      baseFare: positiveNumber(() => t("validation.fields.baseFare")),
      perKm: positiveNumber(() => t("validation.fields.perKm")),
   }),
});

export const PricingValidationSchema = {
   updateOrCreateSchema,
};

export type TUpdateOrCreatePayload = z.infer<
   typeof updateOrCreateSchema.shape.body
>;
