import httpStatus from "http-status";
import { catchAsync } from "../../utils/catch-async";
import { sendResponse } from "../../utils/send-response";
import { SupportServices } from "./support.services";
import { getCurrentLocale, t } from "../../locale";

const createSupportMessage = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await SupportServices.createSupportMessage(req.body);

   sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: t("support.success.created", undefined, locale),
      data: result,
   });
});

const getAllSupportMessages = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await SupportServices.getAllSupportMessages(req.query);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("support.success.retrievedAll", undefined, locale),
      meta: result.meta,
      data: result.data,
   });
});

const updateSupportMessage = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { id } = req.params;
   const result = await SupportServices.updateSupportMessage(
      id as string,
      req.body,
   );

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("support.success.updated", undefined, locale),
      data: result,
   });
});

const deleteSupportMessage = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { id } = req.params;
   const result = await SupportServices.deleteSupportMessage(id as string);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("support.success.deleted", undefined, locale),
      data: result,
   });
});

export const SupportController = {
   createSupportMessage,
   getAllSupportMessages,
   updateSupportMessage,
   deleteSupportMessage,
};

