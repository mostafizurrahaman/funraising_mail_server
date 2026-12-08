import httpStatus from "http-status";
import { ZodError } from "zod";
import { getCurrentLocale, t, type Locale } from "../locale";
import type { IErrorSources, ISendErrorResponse } from "../types";

export const handleZodError = (
   err: ZodError,
   locale: Locale = getCurrentLocale(),
): ISendErrorResponse => {
   const errorSources: IErrorSources[] = err.issues.map((issue) => {
      const lastSegment = issue.path[issue.path.length - 1];
      const path: string | number =
         typeof lastSegment === "number"
            ? lastSegment
            : lastSegment !== undefined
              ? String(lastSegment)
              : "";

      return {
         path,
         message: issue.message || t("errors.validation.failed", undefined, locale),
      };
   });

   const message =
      errorSources[0]?.message ??
      t("errors.validation.failed", undefined, locale);

   return {
      statusCode: httpStatus.BAD_REQUEST,
      message,
      errorSources: errorSources.length
         ? errorSources
         : [{ path: "", message }],
   };
};
