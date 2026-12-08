import httpStatus from "http-status";
import { catchAsync, getUserFromRequest, sendResponse } from "../../utils";
import { DriverServices } from "./driver.services";
import type { TMulterFile } from "../../types/multer.types";
import type { TGetAllDriverQuery } from "./driver.validation";
import { getCurrentLocale, t } from "../../locale";

const createDriver = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const payload = req.body;
   const profileImage = req.file as TMulterFile;

   const result = await DriverServices.createDriverIntoDB(
      user,
      payload,
      profileImage,
   );

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.CREATED,
      message: t("driver.success.created", undefined, locale),
      data: result,
   });
});

const getAllDrivers = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);

   const query = req.query as unknown as TGetAllDriverQuery;

   const result = await DriverServices.getAllDrivers(user, query);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("driver.success.retrievedAll", undefined, locale),
      data: result.data,
      meta: result.meta,
   });
});

const setNewPassword = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const driverId = req.params.driverId as string;

   const result = await DriverServices.setNewPassword(user, driverId, req.body);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("driver.success.passwordUpdated", undefined, locale),
      data: result,
   });
});

const updateStatus = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const driverId = req.params.driverId as string;

   const result = await DriverServices.updateStatus(user, driverId, req.body);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("driver.success.statusUpdated", undefined, locale),
      data: result,
   });
});

const deleteDriverById = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const driverId = req.params.driverId as string;

   const result = await DriverServices.deleteDriverById(user, driverId);

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("driver.success.deleted", undefined, locale),
      data: result,
   });
});

export const DriverController = {
   createDriver,
   getAllDrivers,
   setNewPassword,
   updateStatus,
   deleteDriverById,
};
