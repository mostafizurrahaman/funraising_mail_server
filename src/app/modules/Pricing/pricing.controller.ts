import httpStatus from "http-status";
import { catchAsync, getUserFromRequest, sendResponse } from "../../utils";
import { PricingServices } from "./pricing.services";
import { getCurrentLocale, t } from "../../locale";

const updateAndCreatePricing = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await PricingServices.updateAndCreatePricing(req.body);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("pricing.success.setup", undefined, locale),
      data: result,
   });
});

const getPricingForCompany = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await PricingServices.getPricingForCompany();

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("pricing.success.retrieved", undefined, locale),
      data: result,
   });
});

const getPublicPricingByCompanyId = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await PricingServices.getPublicPricingByCompanyId();

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("pricing.success.publicRetrieved", undefined, locale),
      data: result,
   });
});

export const PricingController = {
   updateAndCreatePricing,
   getPricingForCompany,
   getPublicPricingByCompanyId,
};
