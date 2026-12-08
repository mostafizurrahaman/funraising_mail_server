import type multer from "multer";
import httpStatus from "http-status";
import type { Request } from "express";
import { isFileExtensionAllowed } from "./filter-by-extension";
import type { FileValidationConfig } from "../../types/multer.types";
import { AppError } from "../../errors";
import { getCurrentLocale, t } from "../../locale";

export const multerFileFilter = (config: FileValidationConfig) => {
   return (
      req: Request,
      file: Express.Multer.File,
      cb: multer.FileFilterCallback,
   ) => {
      try {
         const locale = req.locale ?? getCurrentLocale();
         const isAllowed = isFileExtensionAllowed(
            file.originalname,
            config,
            locale,
         );
         if (!isAllowed) {
            return cb(
               new AppError(
                  httpStatus.BAD_REQUEST,
                  t(
                     "errors.upload.fileTypeNotAllowed",
                     { filename: file.originalname },
                     locale,
                  ),
               ),
            );
         }

         cb(null, true);
      } catch (err) {
         cb(err as Error);
      }
   };
};
