import {
   catchAsync,
   getUserFromRequest,
   sendResponse,
   setCookie,
} from "../../utils";
import httpStatus from "http-status";
import { AppError } from "../../errors";
import { AuthServices } from "./auth.services";
import { TMulterFile } from "@/app/types/multer.types";
import { getCurrentLocale, t } from "../../locale";

interface ISignUpFiles {
   profileImage: TMulterFile[];
   documents: TMulterFile[];
}

// 1. Signup (Owner)
const signUp = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const payload = req.body;
   console.log(req.files);
   const files = req.files as unknown as ISignUpFiles;
   const profileImage = files?.profileImage?.[0] as TMulterFile;
   const documents = files?.documents as TMulterFile[];

   console.log({
      documents,
   });

   const result = await AuthServices.signupIntoDB(
      payload,
      profileImage,
      documents,
   );

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.CREATED,
      message: t("auth.success.signup", undefined, locale),
      data: result,
   });
});

// ? Organization Login:
const organizationLogin = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const payload = req.body;

   const result = await AuthServices.organizationLogin(payload);

   setCookie(res, "refreshToken", result.refreshToken, {
      httpOnly: false,
      secure: true,
      maxAge: 60 * 60 * 24 * 1000 * 365,
      sameSite: "none",
      path: "/",
   });

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("auth.success.organizationLogin", undefined, locale),
      data: result,
   });
});

const adminLogin = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const payload = req.body;

   const result = await AuthServices.adminLogin(payload);

   setCookie(res, "refreshToken", result.refreshToken, {
      httpOnly: false,
      secure: true,
      maxAge: 60 * 60 * 24 * 1000 * 365,
      sameSite: "none",
      path: "/",
   });

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("auth.success.adminLogin", undefined, locale),
      data: result,
   });
});

const driverLogin = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const payload = req.body;

   const result = await AuthServices.driverLogin(payload);

   setCookie(res, "refreshToken", result.refreshToken, {
      httpOnly: false,
      secure: true,
      maxAge: 60 * 60 * 24 * 1000 * 365,
      sameSite: "none",
      path: "/",
   });

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("auth.success.driverLogin", undefined, locale),
      data: result,
   });
});

// ?? Get my profile:
const getMe = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);

   const result = await AuthServices.getProfileFromDB(user);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("auth.success.profileRetrieved", undefined, locale),
      data: result,
   });
});

// ?? Logout
const logout = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   res.clearCookie("refreshToken", {
      httpOnly: false,
      secure: true,
      sameSite: "none",
      path: "/",
   });

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("auth.success.logout", undefined, locale),
      data: null,
   });
});

// ?? Verify Email
const verifyEmail = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { token } = req.body ?? {};

   if (!token) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("auth.errors.tokenRequired", undefined, locale),
      );
   }

   const result = await AuthServices.verifyEmail(token);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("auth.success.emailVerified", undefined, locale),
      data: result,
   });
});

// ?? Resend Verification Email
const resendVerificationEmail = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { email } = req.body ?? {};

   if (!email) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("auth.errors.emailRequired", undefined, locale),
      );
   }

   const result = await AuthServices.resendVerificationEmail(email);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("auth.success.verificationEmailResent", undefined, locale),
      data: result,
   });
});

const forgetPassword = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const payload = req.body;
   await AuthServices.forgetPassword(payload);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("auth.success.passwordResetLinkSent", undefined, locale),
      data: null,
   });
});

const resetPassword = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const payload = req.body;
   await AuthServices.resetPassword(payload);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("auth.success.passwordReset", undefined, locale),
      data: null,
   });
});

const updateProfile = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const payload = req.body;
   const files = req.files as unknown as { profileImage?: TMulterFile[] };
   const profileImage = files?.profileImage?.[0] as TMulterFile | undefined;

   const result = await AuthServices.updateProfile(user, payload, profileImage);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("auth.success.profileUpdated", undefined, locale),
      data: result,
   });
});

const updatePassword = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const payload = req.body;

   await AuthServices.updatePassword(user, payload);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("auth.success.passwordUpdated", undefined, locale),
      data: null,
   });
});

export const AuthController = {
   signUp,
   organizationLogin,
   adminLogin,
   driverLogin,
   getMe,
   logout,
   verifyEmail,
   resendVerificationEmail,
   forgetPassword,
   resetPassword,
   updateProfile,
   updatePassword,
};
