import mongoose from "mongoose";
import httpStatus from "http-status";
import { getCurrentLocale, t, type Locale } from "../locale";
import type { IErrorSources, ISendErrorResponse } from "../types";

export const handleValidationError = (
   err: mongoose.Error.ValidationError,
   locale: Locale = getCurrentLocale(),
): ISendErrorResponse => {
   const errorSources: IErrorSources[] = Object.values(err.errors).map(
      (val: mongoose.Error.ValidatorError | mongoose.Error.CastError) => {
         const fieldPath = val.path || "";

         if (val.name === "CastError") {
            const rawValue = (val as mongoose.Error.CastError).value;
            const safeValue =
               typeof rawValue === "object" && rawValue !== null
                  ? JSON.stringify(rawValue)
                  : String(rawValue ?? "");

            return {
               path: fieldPath,
               message: fieldPath
                  ? t(
                       "errors.cast.invalidValue",
                       { path: fieldPath, value: safeValue },
                       locale,
                    )
                  : t("errors.cast.invalidId", undefined, locale),
            };
         }

         const validatorErr = val as mongoose.Error.ValidatorError;
         const kind = validatorErr.kind;
         let message: string;

         switch (kind) {
            case "required":
               message = t(
                  "errors.validation.required",
                  { path: fieldPath },
                  locale,
               );
               break;
            case "enum": {
               const rawValue = validatorErr.value;
               const safeValue =
                  typeof rawValue === "object" && rawValue !== null
                     ? JSON.stringify(rawValue)
                     : String(rawValue ?? "");
               message = t(
                  "errors.validation.enum",
                  {
                     path: fieldPath,
                     value: safeValue,
                  },
                  locale,
               );
               break;
            }
            case "min":
               message = t(
                  "errors.validation.min",
                  { path: fieldPath },
                  locale,
               );
               break;
            case "max":
               message = t(
                  "errors.validation.max",
                  { path: fieldPath },
                  locale,
               );
               break;
            case "minlength":
               message = t(
                  "errors.validation.minlength",
                  { path: fieldPath },
                  locale,
               );
               break;
            case "maxlength":
               message = t(
                  "errors.validation.maxlength",
                  { path: fieldPath },
                  locale,
               );
               break;
            case "user defined":
               message =
                  validatorErr.message ||
                  t("errors.validation.invalidField", { path: fieldPath }, locale);
               break;
            default:
               message = t(
                  "errors.validation.invalidField",
                  { path: fieldPath },
                  locale,
               );
               break;
         }

         return {
            path: fieldPath,
            message,
         };
      },
   );

   const statusCode: number = httpStatus.BAD_REQUEST;
   const message =
      errorSources[0]?.message ??
      t("errors.validation.failed", undefined, locale);

   return {
      statusCode,
      message,
      errorSources: errorSources.length
         ? errorSources
         : [{ path: "", message }],
   };
};
