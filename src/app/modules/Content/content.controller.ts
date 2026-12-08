import httpStatus from "http-status";
import { catchAsync } from "../../utils/catch-async";
import { sendResponse } from "../../utils/send-response";
import { ContentServices } from "./content.services";
import { getUserFromRequest } from "../../utils";
import type { ContentType } from "./content.interface";
import {
   getCurrentLocale,
   t,
   type Locale,
   type TranslationKey,
} from "../../locale";

const CONTENT_TYPE_KEYS: Record<ContentType, TranslationKey> = {
   impressum: "content.types.impressum",
   terms: "content.types.terms",
   privacy: "content.types.privacy",
};

const getLocalizedContentType = (type: string, locale: Locale): string => {
   const key = CONTENT_TYPE_KEYS[type as ContentType];
   return key ? t(key, undefined, locale) : type;
};

const upsertContent = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const result = await ContentServices.upsertContent({
      ...req.body,
      updatedBy: user?._id,
   });

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t(
         "content.success.updated",
         { type: getLocalizedContentType(String(req.body.type), locale) },
         locale,
      ),
      data: result,
   });
});

const getContentByType = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { type } = req.params;
   const result = await ContentServices.getContentByType(type as ContentType);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t(
         "content.success.retrieved",
         { type: getLocalizedContentType(String(type), locale) },
         locale,
      ),
      data: result,
   });
});

const getAllContents = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await ContentServices.getAllContents();

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("content.success.retrievedAll", undefined, locale),
      data: result,
   });
});

export const ContentController = {
   upsertContent,
   getContentByType,
   getAllContents,
};

