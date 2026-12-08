import type {
   FileExtension,
   FileValidationConfig,
} from "../../types/multer.types";
import httpStatus from "http-status";
import { FILE_CATEGORY_MAP } from "./constant";
import { AppError } from "../../errors";
import { getCurrentLocale, t, type Locale } from "../../locale";

export const isFileExtensionAllowed = (
   filename: string,
   config: FileValidationConfig,
   locale: Locale = getCurrentLocale(),
) => {
   const lastDot = filename.lastIndexOf(".");
   if (lastDot <= 0 || lastDot === filename.length - 1) {
      return false;
   }
   const extension = filename.slice(lastDot + 1).toLowerCase();

   const categoryExtensions: FileExtension[] = [];

   if (
      config?.category &&
      Array.isArray(config?.category) &&
      config?.category?.length > 0
   ) {
      config?.category?.forEach((category) => {
         const extensions = FILE_CATEGORY_MAP?.[category!];
         if (Array.isArray(extensions)) {
            categoryExtensions.push(...extensions);
         }
      });
   }

   if (config?.category && !Array.isArray(config?.category)) {
      const extensions = FILE_CATEGORY_MAP?.[config.category!];
      if (Array.isArray(extensions)) {
         categoryExtensions.push(...extensions);
      }
   }

   const allowedExtensions: readonly FileExtension[] =
      config.allowedExtensions ?? (config?.category ? categoryExtensions : []);

   if (!allowedExtensions.length) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("errors.upload.invalidFilterConfig", undefined, locale),
      );
   }

   return allowedExtensions.includes(extension as FileExtension);
};
