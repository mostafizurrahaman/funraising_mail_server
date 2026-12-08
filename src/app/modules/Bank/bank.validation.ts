import { t } from "../../locale";
import {
   enumString,
   optionalEnumString,
   optionalString,
   requiredString,
} from "../../utils";
import z from "zod";
import { CountryValues, CurrencyValues } from "./bank.constant";

const createSchema = z.object({
   body: z.object({
      bankName: requiredString(() => t("validation.fields.bankName")),
      accountHolder: requiredString(() => t("validation.fields.accountHolder")),
      iban: requiredString(() => t("validation.fields.iban")),
      bic: requiredString(() => t("validation.fields.bic")),
      country: enumString(
         CountryValues,
         () => t("validation.fields.country"),
      ).default("Germany"),
      currency: enumString(
         CurrencyValues,
         () => t("validation.fields.currency"),
      ).default("eur"),
   }),
});

const updateSchema = z.object({
   body: z.object({
      bankName: optionalString(() => t("validation.fields.bankName")),
      accountHolder: optionalString(() => t("validation.fields.accountHolder")),
      iban: optionalString(() => t("validation.fields.iban")),
      bic: optionalString(() => t("validation.fields.bic")),
      country: optionalEnumString(
         CountryValues,
         () => t("validation.fields.country"),
      ),
      currency: optionalEnumString(
         CurrencyValues,
         () => t("validation.fields.currency"),
      ),
   }),
});

export const BankValidationSchema = {
   createSchema,
   updateSchema,
};

export type TCreateBankPayload = z.infer<typeof createSchema.shape.body>;
export type TUpdateBankPayload = z.infer<typeof updateSchema.shape.body>;
