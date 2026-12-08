import httpStatus from "http-status";
import { catchAsync } from "../../utils/catch-async";
import { sendResponse } from "../../utils/send-response";
import { FAQServices } from "./faq.services";
import { getCurrentLocale, t } from "../../locale";

const createFAQ = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await FAQServices.createFAQ(req.body);

   sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: t("faq.success.created", undefined, locale),
      data: result,
   });
});

const getAllFAQs = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await FAQServices.getAllFAQs(req.query);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("faq.success.retrievedAll", undefined, locale),
      data: result,
   });
});

const getSingleFAQ = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { id } = req.params;
   const result = await FAQServices.getSingleFAQ(id as string);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("faq.success.retrieved", undefined, locale),
      data: result,
   });
});

const updateFAQ = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { id } = req.params;
   const result = await FAQServices.updateFAQ(id as string, req.body);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("faq.success.updated", undefined, locale),
      data: result,
   });
});

const deleteFAQ = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { id } = req.params;
   const result = await FAQServices.deleteFAQ(id as string);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("faq.success.deleted", undefined, locale),
      data: result,
   });
});

export const FAQController = {
   createFAQ,
   getAllFAQs,
   getSingleFAQ,
   updateFAQ,
   deleteFAQ,
};

