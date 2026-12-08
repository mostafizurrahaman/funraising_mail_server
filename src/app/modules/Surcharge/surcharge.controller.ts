import httpStatus from "http-status";
import { catchAsync, getUserFromRequest, sendResponse } from "../../utils";
import { SurchargeServices } from "./surcharge.services";
import { getCurrentLocale, t } from "../../locale";

const createSurcharge = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const payload = req.body;
   const user = await getUserFromRequest(req);
   await SurchargeServices.createSurchargeIntoDB(user, payload);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.CREATED,
      message: t("surcharge.success.created", undefined, locale),
      data: null,
   });
});

const updateSurchargeByID = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const payload = req.body;
   const surchargeId = req.params.id as string;
   const user = await getUserFromRequest(req);
   const result = await SurchargeServices.updateSurchargeIntoDBById(
      user,
      surchargeId,
      payload,
   );

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("surcharge.success.updated", undefined, locale),
      data: result,
   });
});

const deleteSurchargeById = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const surchargeId = req.params.id as string;
   const user = await getUserFromRequest(req);
   const result = await SurchargeServices.deleteSurchargeByIDFromDB(
      user,
      surchargeId,
   );

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("surcharge.success.deleted", undefined, locale),
      data: result,
   });
});

const getAllSurchargeByCompanyId = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const companyId = req.params.companyId as string;
   const result = await SurchargeServices.getAllSurchargeFromDB(companyId);
   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("surcharge.success.retrievedAll", undefined, locale),
      data: result,
   });
});

export const SurchargeController = {
   createSurcharge,
   updateSurchargeByID,
   getAllSurchargeByCompanyId,
   deleteSurchargeById,
};
