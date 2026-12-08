import httpStatus from "http-status";
import { catchAsync } from "../../utils/catch-async";
import { sendResponse } from "../../utils/send-response";
import { PostalCodeServices } from "./postalCode.services";
import { getCurrentLocale, t } from "../../locale";

const getAllPostalCodes = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await PostalCodeServices.getAllPostalCodes(req.query);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("postalCode.success.retrievedAll", undefined, locale),
      meta: result.meta,
      data: result.data,
   });
});

const getAllPostalCodeList = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await PostalCodeServices.getAllPostalCodeList();

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("postalCode.success.listRetrieved", undefined, locale),
      data: result,
   });
});

const getPostalCodesByRegion = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { regionSlug } = req.params;
   const result = await PostalCodeServices.getPostalCodesByRegionSlug(
      regionSlug as string,
   );

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t(
         "postalCode.success.regionRetrieved",
         { regionSlug: String(regionSlug) },
         locale,
      ),
      data: result,
   });
});

const getPostalCodeByCode = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { codeOrSlug } = req.params;
   const result = await PostalCodeServices.getPostalCodeByCodeOrSlug(
      codeOrSlug as string,
   );

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("postalCode.success.detailsRetrieved", undefined, locale),
      data: result,
   });
});

const getPostalCodeStats = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await PostalCodeServices.getPostalCodeStats();

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("postalCode.success.statsRetrieved", undefined, locale),
      data: result,
   });
});

const seedPostalCodes = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const customPath = req.body?.filePath;
   const result = await PostalCodeServices.seedPostalCodesFromJSON(customPath);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("postalCode.success.seeded", undefined, locale),
      data: result,
   });
});

export const PostalCodeControllers = {
   getAllPostalCodes,
   getAllPostalCodeList,
   getPostalCodesByRegion,
   getPostalCodeByCode,
   getPostalCodeStats,
   seedPostalCodes,
};
