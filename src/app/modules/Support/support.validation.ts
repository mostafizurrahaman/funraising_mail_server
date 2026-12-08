import z from "zod";
import { t } from "../../locale";

const createSupportSchema = z.object({
   body: z.object({
      name: z
         .string({ error: () => t("validation.support.nameRequired") })
         .min(2),
      email: z
         .string({ error: () => t("validation.support.validEmailRequired") })
         .email({ error: () => t("validation.support.validEmailRequired") }),
      phone: z.string().optional(),
      subject: z
         .string({ error: () => t("validation.support.subjectRequired") })
         .min(2),
      message: z
         .string({ error: () => t("validation.support.messageRequired") })
         .min(5),
   }),
});

const updateSupportSchema = z.object({
   body: z.object({
      status: z.enum(["new", "in_progress", "resolved"]).optional(),
      adminNote: z.string().optional(),
   }),
});

export const SupportValidation = {
   createSupportSchema,
   updateSupportSchema,
};

