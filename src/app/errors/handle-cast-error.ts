import mongoose from "mongoose";
import httpStatus from "http-status";
import { getCurrentLocale, t, type Locale } from "../locale";
import type { IErrorSources, ISendErrorResponse } from "../types";

export const handleCastError = (
   err: mongoose.Error.CastError,
   locale: Locale = getCurrentLocale(),
): ISendErrorResponse => {
   const rawValue = err.value;
   const safeValue =
      typeof rawValue === "object" && rawValue !== null
         ? JSON.stringify(rawValue)
         : String(rawValue ?? "");
   const fieldPath = err.path || "";

   const detailMessage = fieldPath
      ? t("errors.cast.invalidValue", { path: fieldPath, value: safeValue }, locale)
      : t("errors.cast.invalidId", undefined, locale);

   const errorSources: IErrorSources[] = [
      {
         path: fieldPath,
         message: detailMessage,
      },
   ];

   return {
      statusCode: httpStatus.BAD_REQUEST,
      message: t("errors.cast.invalidId", undefined, locale),
      errorSources,
   };
};
