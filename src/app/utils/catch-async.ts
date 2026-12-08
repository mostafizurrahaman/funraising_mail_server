import type { NextFunction, Request, RequestHandler, Response } from "express";
import { getCurrentLocale, runWithLocale } from "../locale";

export const catchAsync = (fn: RequestHandler) => {
   return (req: Request, res: Response, next: NextFunction) => {
      const locale = req.locale ?? getCurrentLocale();
      return runWithLocale(locale, () =>
         Promise.resolve(fn(req, res, next)).catch((err) => next(err)),
      );
   };
};
