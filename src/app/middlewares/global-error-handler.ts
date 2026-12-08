/* eslint-disable no-unused-vars */
/* eslint-disable @typescript-eslint/no-unused-vars */

import httpStatus from "http-status";
import multer from "multer";
import { ZodError } from "zod";
import { configs } from "../configs";
import type { ErrorRequestHandler } from "express";
import {
   AppError,
   handleCastError,
   handleDuplicateError,
   handleMulterError,
   handleValidationError,
   handleZodError,
} from "../errors";
import { getCurrentLocale, t } from "../locale";
import type { IErrorSources } from "../types";

const globalErrorHandler: ErrorRequestHandler = async (err, req, res, next) => {
   const locale = req.locale ?? getCurrentLocale();
   const defaultMessage = t(
      "errors.common.somethingWentWrong",
      undefined,
      locale,
   );

   let statusCode: number = httpStatus.INTERNAL_SERVER_ERROR;
   let message: string = defaultMessage;

   let errorSources: IErrorSources[] = [
      {
         path: "",
         message: defaultMessage,
      },
   ];

   if (err instanceof ZodError) {
      const simplifiedError = handleZodError(err, locale);

      statusCode = simplifiedError.statusCode;
      message = simplifiedError.message;
      errorSources = simplifiedError.errorSources;
   } else if (err?.name === "ValidationError") {
      const simplifiedError = handleValidationError(err, locale);
      statusCode = simplifiedError.statusCode;
      message = simplifiedError.message;
      errorSources = simplifiedError.errorSources;
   } else if (err?.name === "CastError") {
      const simplifiedError = handleCastError(err, locale);
      statusCode = simplifiedError.statusCode;
      message = simplifiedError.message;
      errorSources = simplifiedError.errorSources;
   } else if (err?.code === 11000 || err?.cause?.code === 11000) {
      const simplifiedError = handleDuplicateError(err, locale);
      statusCode = simplifiedError.statusCode;
      message = simplifiedError.message;
      errorSources = simplifiedError.errorSources;
   } else if (
      err instanceof multer.MulterError ||
      err?.name === "MulterError"
   ) {
      const simplifiedError = handleMulterError(
         err as multer.MulterError,
         locale,
      );
      statusCode = simplifiedError.statusCode;
      message = simplifiedError.message;
      errorSources = simplifiedError.errorSources;
   } else if (
      err instanceof SyntaxError &&
      "status" in err &&
      (err as { status?: number }).status === 400 &&
      "body" in err
   ) {
      statusCode = httpStatus.BAD_REQUEST;
      message = t("errors.common.invalidJson", undefined, locale);
      errorSources = [
         {
            path: "",
            message,
         },
      ];
   } else if (err instanceof AppError) {
      statusCode = err.statusCode;
      message = err.message || defaultMessage;
      errorSources = [
         {
            path: "",
            message,
         },
      ];
   } else if (err instanceof Error) {
      message = err?.message || defaultMessage;
      errorSources = [
         {
            path: "",
            message,
         },
      ];
   }

   return res.status(statusCode).send({
      success: false,
      message,
      errorSources,
      stack: configs?.nodeEnv === "development" ? err?.stack : null,
   });
};

export default globalErrorHandler;
