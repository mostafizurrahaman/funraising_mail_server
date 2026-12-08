/* eslint-disable @typescript-eslint/no-explicit-any */
import type { Request } from "express";
import httpStatus from "http-status";
import { AppError } from "../errors";
import { getCurrentLocale, t } from "../locale";

export const getUserFromRequest = (req: Request) => {
   const user = req.user;

   if (!user) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("auth.errors.userNotFound", undefined, req.locale ?? getCurrentLocale()),
      );
   }

   return user;
};
