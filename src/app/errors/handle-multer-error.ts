import httpStatus from "http-status";
import type multer from "multer";
import { getCurrentLocale, t, type Locale, type TranslationKey } from "../locale";
import type { IErrorSources, ISendErrorResponse } from "../types";

const MULTER_ERROR_KEYS = {
   LIMIT_PART_COUNT: "errors.multer.LIMIT_PART_COUNT",
   LIMIT_FILE_SIZE: "errors.multer.LIMIT_FILE_SIZE",
   LIMIT_FILE_COUNT: "errors.multer.LIMIT_FILE_COUNT",
   LIMIT_FIELD_KEY: "errors.multer.LIMIT_FIELD_KEY",
   LIMIT_FIELD_VALUE: "errors.multer.LIMIT_FIELD_VALUE",
   LIMIT_FIELD_COUNT: "errors.multer.LIMIT_FIELD_COUNT",
   LIMIT_UNEXPECTED_FILE: "errors.multer.LIMIT_UNEXPECTED_FILE",
   MISSING_FIELD_NAME: "errors.multer.MISSING_FIELD_NAME",
   LIMIT_FIELD_NESTING: "errors.multer.LIMIT_FIELD_NESTING",
} as const satisfies Record<string, TranslationKey>;

export const handleMulterError = (
   err: multer.MulterError,
   locale: Locale = getCurrentLocale(),
): ISendErrorResponse => {
   const key: TranslationKey = Object.prototype.hasOwnProperty.call(
      MULTER_ERROR_KEYS,
      err.code,
   )
      ? MULTER_ERROR_KEYS[err.code as keyof typeof MULTER_ERROR_KEYS]
      : "errors.multer.DEFAULT";

   const message = t(key, undefined, locale);
   const errorSources: IErrorSources[] = [
      {
         path: err.field ?? "",
         message,
      },
   ];

   return {
      statusCode: httpStatus.BAD_REQUEST,
      message,
      errorSources,
   };
};
