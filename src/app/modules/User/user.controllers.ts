import { catchAsync, getUserFromRequest, sendResponse } from "../../utils";
import httpStatus from "http-status";
import { UserServices } from "./user.services";
import { getCurrentLocale, t } from "../../locale";

const getAllUser = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const query = req.query;

   const result = await UserServices.getAllUserFromDB(query);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("user.success.retrievedAll", undefined, locale),
      data: result.data,
      meta: result.meta,
   });
});

const updateStatus = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const userId = req.params.userId as string;
   console.log({
      userId,
   });

   const result = await UserServices.updateStatus(user, userId, req.body);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("user.success.statusUpdated", undefined, locale),
      data: result,
   });
});

const getCompanyByCode = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const companyCode = req.params.companyCode as string;

   const result = await UserServices.getCompanyByCompanyCode(companyCode);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("user.success.companyRetrieved", undefined, locale),
      data: result,
   });
});

export const userController = {
   getAllUser,
   updateStatus,
   getCompanyByCode,
};
