import httpStatus from "http-status";
import { catchAsync } from "../../utils/catch-async";
import { sendResponse } from "../../utils/send-response";
import { DriverPortalServices } from "./driver-portal.services";
import { getUserFromRequest } from "../../utils";
import { getCurrentLocale, t } from "../../locale";

const getAvailableRides = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await DriverPortalServices.getAvailableRides(
      String(req.user._id),
   );

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("driverPortal.success.availableRidesFetched", undefined, locale),
      data: result,
   });
});

const getMyRides = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await DriverPortalServices.getMyRides(String(req.user._id));

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("driverPortal.success.myRidesFetched", undefined, locale),
      data: result,
   });
});

const acceptRide = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await DriverPortalServices.acceptRide(
      String(req.user._id),
      req.params.id as string,
   );

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("driverPortal.success.rideAccepted", undefined, locale),
      data: result,
   });
});

const releaseRide = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await DriverPortalServices.releaseRide(
      String(req.user._id),
      req.params.id as string,
   );

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("driverPortal.success.rideReleased", undefined, locale),
      data: result,
   });
});

const getDriverOverview = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const result = await DriverPortalServices.getDriverOverview(
      user?._id?.toString(),
   );

   sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: t("driverPortal.success.overviewFetched", undefined, locale),
      data: result,
   });
});

export const DriverPortalController = {
   getAvailableRides,
   getMyRides,
   acceptRide,
   releaseRide,
   getDriverOverview,
};
