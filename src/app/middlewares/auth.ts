import httpStatus from "http-status";
import type {
   TAuthRole,
   TAuthStatus,
} from "../modules/Auth/auth.interface";
import { catchAsync, verifyToken } from "../utils";
import { AppError } from "../errors";
import { configs } from "../configs";
import { Auth } from "../modules/Auth/auth.model";
import { AuthStatus } from "../modules/Auth/auth.constant";
import { getCurrentLocale, t, type TranslationKey } from "../locale";

const AUTH_STATUS_KEYS: Record<TAuthStatus, TranslationKey> = {
   [AuthStatus.PENDING]: "auth.status.pending",
   [AuthStatus.ACTIVE]: "auth.status.active",
   [AuthStatus.BLOCKED]: "auth.status.blocked",
   [AuthStatus.REJECTED]: "auth.status.rejected",
};

export const auth = (...requiredRoles: TAuthRole[]) => {
   return catchAsync(async (req, res, next) => {
      const locale = req.locale ?? getCurrentLocale();

      /**
       * 1. Extract access token
       */
      const authHeader = req.headers.authorization;
      if (!authHeader?.startsWith("Bearer ")) {
         throw new AppError(
            httpStatus.UNAUTHORIZED,
            t("auth.errors.authTokenMissing", undefined, locale),
         );
      }

      const token = authHeader.split(" ")[1];

      /**
       * 2. Verify and decode token
       */
      const decoded = verifyToken(
         token as string,
         configs.accessTokenSecret,
         locale,
      );

      if (!decoded?.email) {
         throw new AppError(
            httpStatus.UNAUTHORIZED,
            t("auth.errors.invalidAccessToken", undefined, locale),
         );
      }

      /**
       * 3. Fetch user
       */
      const user = await Auth.findOne({ email: decoded.email });
      if (!user) {
         throw new AppError(
            httpStatus.UNAUTHORIZED,
            t("auth.errors.notAuthorized", undefined, locale),
         );
      }

      if (user.status !== AuthStatus.ACTIVE) {
         const statusKey = AUTH_STATUS_KEYS[user.status as TAuthStatus];
         const localizedStatus = statusKey
            ? t(statusKey, undefined, locale)
            : String(user.status);
         throw new AppError(
            httpStatus.FORBIDDEN,
            t(
               "auth.errors.notAuthorizedStatus",
               { status: localizedStatus },
               locale,
            ),
         );
      }

      /**
       * 5. Token invalidation check
       */
      if (
         user.passwordChangedAt &&
         (await Auth.isTokenStale(
            user.passwordChangedAt,
            decoded.iat as number,
         ))
      ) {
         throw new AppError(
            httpStatus.UNAUTHORIZED,
            t("auth.errors.tokenExpiredRelogin", undefined, locale),
         );
      }

      /**
       * 6. Role-based access control (RBAC)
       */
      if (requiredRoles.length && !requiredRoles.includes(user.role)) {
         throw new AppError(
            httpStatus.FORBIDDEN,
            t("auth.errors.forbiddenResource", undefined, locale),
         );
      }

      /**
       * 7. Attach user to request
       */
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      req.user = user;

      next();
   });
};
