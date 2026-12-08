/* eslint-disable @typescript-eslint/no-explicit-any */

import httpStatus from "http-status";
import { getCurrentLocale, t, type Locale } from "../locale";
import type { IErrorSources, ISendErrorResponse } from "../types";

export const handleDuplicateError = (
   err: any,
   locale: Locale = getCurrentLocale(),
): ISendErrorResponse => {
   const keyPattern =
      err?.keyPattern && Object.keys(err.keyPattern).length > 0
         ? err.keyPattern
         : err?.cause?.keyPattern &&
             Object.keys(err.cause.keyPattern).length > 0
           ? err.cause.keyPattern
           : {};
   const keyValue =
      err?.keyValue && Object.keys(err.keyValue).length > 0
         ? err.keyValue
         : err?.cause?.keyValue && Object.keys(err.cause.keyValue).length > 0
           ? err.cause.keyValue
           : {};
   const keys = Object.keys(keyPattern);
   let message = "";
   let path = keys[0] ?? "";

   if (keys.includes("user") && keys.includes("globalSurcharge")) {
      message = t("errors.duplicate.surchargeAlreadyAdded", undefined, locale);
      path = "globalSurcharge";
   } else if (keys.length > 1) {
      const fields = keys.join(
         t("errors.duplicate.andConnector", undefined, locale),
      );
      message = t("errors.duplicate.combinationExists", { fields }, locale);
      path = keys.join("_");
   } else if (keys.length === 1 && path) {
      const value = String(keyValue[path] ?? "");
      message = t("errors.duplicate.fieldExists", { field: path, value }, locale);
   } else {
      message = t("errors.duplicate.generic", undefined, locale);
   }

   const errorSources: IErrorSources[] = [
      {
         path,
         message,
      },
   ];
   const statusCode: number = httpStatus.BAD_REQUEST;

   return {
      statusCode,
      message,
      errorSources,
   };
};
