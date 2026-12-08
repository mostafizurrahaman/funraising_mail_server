import httpStatus from "http-status";
import { catchAsync } from "../../utils";
import { sendResponse } from "../../utils";
import { GlobalSurchargeServices } from "./globalSurcharge.services";
import { getCurrentLocale, t } from "../../locale";

const createGlobalSurcharge = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await GlobalSurchargeServices.createGlobalSurcharge(req.body);

   sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: t("globalSurcharge.success.created", undefined, locale),
      data: result,
   });
});

const getAllGlobalSurcharges = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await GlobalSurchargeServices.getAllGlobalSurcharges();

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("globalSurcharge.success.retrievedAll", undefined, locale),
      data: result,
   });
});

const updateGlobalSurchargeById = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { id } = req.params;
   const result = await GlobalSurchargeServices.updateGlobalSurchargeById(id as string, req.body);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("globalSurcharge.success.updated", undefined, locale),
      data: result,
   });
});

const deleteGlobalSurchargeById = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { id } = req.params;
   const result = await GlobalSurchargeServices.deleteGlobalSurchargeById(id as string);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("globalSurcharge.success.deleted", undefined, locale),
      data: result,
   });
});

export const GlobalSurchargeController = {
   createGlobalSurcharge,
   getAllGlobalSurcharges,
   updateGlobalSurchargeById,
   deleteGlobalSurchargeById,
};
