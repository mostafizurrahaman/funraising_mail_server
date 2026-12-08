// Owner signup schema :

import { t } from "../../locale";
import { GERMANY_PHONE_NUMBER_REGEX } from "../../constants";
import {
   optionalString,
   positiveNumber,
   requiredEmail,
   requiredString,
} from "../../utils";
import z from "zod";

// ?? 1. Signup
const signupSchema = z.object({
   body: z.object({
      name: requiredString(() => t("validation.fields.name")),
      email: requiredEmail(() => t("validation.fields.email")),
      password: requiredString(() => t("validation.fields.password")),
      phone: z
         .string({
            error: () => t("validation.auth.phoneMustBeString"),
         })
         .regex(GERMANY_PHONE_NUMBER_REGEX, {
            error: () => t("validation.auth.phoneInvalid"),
         }),
      companyName: requiredString(() => t("validation.fields.companyName")).min(
         3,
         {
            error: () => t("validation.auth.companyNameMin3"),
         },
      ),
      city: requiredString(() => t("validation.fields.city")),
      address: requiredString(() => t("validation.fields.address")),
      latitude: z.coerce
         .number({
            error: () => t("validation.geo.latitudeMustBeNumber"),
         })
         .min(-90, { error: () => t("validation.geo.latitudeMin") })
         .max(90, { error: () => t("validation.geo.latitudeMax") }),
      longitude: z.coerce
         .number({
            error: () => t("validation.geo.longitudeMustBeNumber"),
         })
         .min(-180, { error: () => t("validation.geo.longitudeMin") })
         .max(180, { error: () => t("validation.geo.longitudeMax") }),
      radiusKm: z.coerce
         .number({
            error: (issue) => {
               if (issue.input === undefined) {
                  return t("validation.auth.radiusRequired");
               }

               return t("validation.auth.radiusMustBeNumber");
            },
         })
         .positive({ error: () => t("validation.auth.radiusPositive") }),
      postalCode: requiredString(() => t("validation.fields.postalCode")),
      fleetSize: positiveNumber(() => t("validation.fields.fleetSize")),
      note: optionalString(() => t("validation.fields.note")).default(""),
   }),
});

// ?? Login **
const loginSchema = z.object({
   body: z.object({
      email: requiredEmail(() => t("validation.fields.email")),
      password: requiredString(() => t("validation.fields.password")),
   }),
});

const forgetPasswordSchema = z.object({
   body: z.object({
      email: requiredEmail(() => t("validation.fields.email")),
   }),
});

const resetPasswordSchema = z.object({
   body: z.object({
      token: requiredString(() => t("validation.fields.token")),
      password: requiredString(() => t("validation.fields.newPassword")).min(
         6,
         { error: () => t("validation.auth.passwordMin6") },
      ),
   }),
});

const updateProfileSchema = z.object({
   body: z.object({
      name: optionalString(() => t("validation.fields.name")),
      phone: z
         .string({
            error: () => t("validation.auth.phoneMustBeString"),
         })
         .regex(GERMANY_PHONE_NUMBER_REGEX, {
            error: () => t("validation.auth.phoneInvalid"),
         })
         .optional(),
   }),
});

const updatePasswordSchema = z.object({
   body: z.object({
      oldPassword: requiredString(() => t("validation.fields.oldPassword")),
      newPassword: requiredString(() => t("validation.fields.newPassword")).min(
         6,
         { error: () => t("validation.auth.passwordMin6") },
      ),
   }),
});

export const AuthValidationSchema = {
   signupSchema,
   loginSchema,
   forgetPasswordSchema,
   resetPasswordSchema,
   updateProfileSchema,
   updatePasswordSchema,
};

export type TSignupPayload = z.infer<typeof signupSchema.shape.body>;
export type TLoginPayload = z.infer<typeof loginSchema.shape.body>;
export type TForgetPasswordPayload = z.infer<typeof forgetPasswordSchema.shape.body>;
export type TResetPasswordPayload = z.infer<typeof resetPasswordSchema.shape.body>;
export type TUpdateProfilePayload = z.infer<typeof updateProfileSchema.shape.body>;
export type TUpdatePasswordPayload = z.infer<typeof updatePasswordSchema.shape.body>;
