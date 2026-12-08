import type { Request, Response } from "express";
import httpStatus from "http-status";
import { getCurrentLocale, t } from "../locale";

export const notFound = (req: Request, res: Response) => {
   const locale = req.locale ?? getCurrentLocale();
   const message = t("common.routeNotFound", undefined, locale);

   return res.status(httpStatus.NOT_FOUND).json({
      success: false,
      message,
      errorSources: [{ path: "", message }],
      stack: null,
   });
};
