import httpStatus from "http-status";
import { catchAsync } from "../../utils/catch-async";
import { sendResponse } from "../../utils/send-response";
import { TrackingStateServices } from "./tracking-state.services";
import { getCurrentLocale, t } from "../../locale";

const getByBookingId = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await TrackingStateServices.getByBookingId(req.params.bookingId as string);
   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("trackingState.success.fetched", undefined, locale),
      data: result,
   });
});

const startTracking = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await TrackingStateServices.startTracking(req.params.bookingId as string);
   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("trackingState.success.started", undefined, locale),
      data: result,
   });
});

const pauseTracking = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await TrackingStateServices.pauseTracking(req.params.bookingId as string);
   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("trackingState.success.paused", undefined, locale),
      data: result,
   });
});

const updateProgress = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { progress } = req.body;
   const result = await TrackingStateServices.updateProgress(req.params.bookingId as string, progress);
   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("trackingState.success.progressUpdated", undefined, locale),
      data: result,
   });
});

const deleteTracking = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const result = await TrackingStateServices.deleteTracking(req.params.bookingId as string);
   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("trackingState.success.deleted", undefined, locale),
      data: result,
   });
});

export const TrackingStateController = {
   getByBookingId,
   startTracking,
   pauseTracking,
   updateProgress,
   deleteTracking
};
