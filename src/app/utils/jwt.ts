/* eslint-disable @typescript-eslint/no-explicit-any */
import jwt from "jsonwebtoken";

import httpStatus from "http-status";
import type { IJwtUserPayload } from "../types/jwt.types";
import { AppError } from "../errors";
import { getCurrentLocale, t, type Locale } from "../locale";

// 1. Create Token
export const createToken = (
   payload: IJwtUserPayload,
   privateKey: string,
   expiresIn: string | number,
   locale: Locale = getCurrentLocale(),
) => {
   try {
      const token = jwt.sign(payload, privateKey, {
         expiresIn: expiresIn as number,
      });
      return token;
   } catch {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("auth.jwt.createFailed", undefined, locale),
      );
   }
};

// 2. Verify jwt token:
export const verifyToken = (
   token: string,
   privateKey: string,
   locale: Locale = getCurrentLocale(),
): IJwtUserPayload => {
   try {
      const decoded = jwt.verify(token, privateKey) as IJwtUserPayload;
      return decoded as IJwtUserPayload;
   } catch (error: any) {
      switch (error.name) {
         case "TokenExpiredError":
            throw new AppError(
               httpStatus.UNAUTHORIZED,
               t("auth.jwt.expired", undefined, locale),
            );
         case "JsonWebTokenError":
            throw new AppError(
               httpStatus.UNAUTHORIZED,
               t("auth.jwt.invalid", undefined, locale),
            );
         case "NotBeforeError":
            throw new AppError(
               httpStatus.UNAUTHORIZED,
               t("auth.jwt.notActive", undefined, locale),
            );
         default:
            throw new AppError(
               httpStatus.FORBIDDEN,
               t("auth.jwt.verifyFailed", undefined, locale),
            );
      }
   }
};
