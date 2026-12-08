import httpStatus from "http-status";
import { catchAsync } from "../../utils/catch-async";
import { sendResponse } from "../../utils/send-response";
import { AdminServices } from "./admin.services";
import { getUserFromRequest } from "../../utils";
import { getCurrentLocale, t } from "../../locale";

const getAllCompanies = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await AdminServices.getAllCompanies(req.query);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("admin.success.companiesFetched", undefined, locale),
      data: result,
   });
});

const updateCompanyStatus = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { id } = req.params;
   const result = await AdminServices.updateCompanyStatus(
      id as string,
      req.body ?? {},
   );

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("admin.success.companyStatusUpdated", undefined, locale),
      data: result,
   });
});

const deleteCompany = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { id } = req.params;
   const result = await AdminServices.deleteCompany(id as string);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("admin.success.companyDeleted", undefined, locale),
      data: result,
   });
});

const getAdminOverview = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await AdminServices.getAdminOverview();

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("admin.success.overviewFetched", undefined, locale),
      data: result,
   });
});

const getCompanyOverview = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = getUserFromRequest(req);
   const result = await AdminServices.getCompanyOverview(user?._id?.toString());

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("admin.success.companyOverviewFetched", undefined, locale),
      data: result,
   });
});

export const AdminController = {
   getAllCompanies,
   updateCompanyStatus,
   deleteCompany,
   getAdminOverview,
   getCompanyOverview,
};
