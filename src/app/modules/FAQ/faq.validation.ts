import z from "zod";
import { t } from "../../locale";

const createFaqSchema = z.object({
   body: z.object({
      question: z
         .string({ error: () => t("validation.faq.questionRequired") })
         .min(3),
      answer: z
         .string({ error: () => t("validation.faq.answerRequired") })
         .min(3),
      category: z.string().optional(),
      order: z.number().optional(),
      isActive: z.boolean().optional(),
   }),
});

const updateFaqSchema = z.object({
   body: z.object({
      question: z.string().min(3).optional(),
      answer: z.string().min(3).optional(),
      category: z.string().optional(),
      order: z.number().optional(),
      isActive: z.boolean().optional(),
   }),
});

export const FAQValidation = {
   createFaqSchema,
   updateFaqSchema,
};

