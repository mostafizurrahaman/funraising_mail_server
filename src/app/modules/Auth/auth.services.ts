import { t } from "../../locale";
import { AppError } from "../../errors";
import { Auth } from "./auth.model";
import type {
   TLoginPayload,
   TSignupPayload,
   TForgetPasswordPayload,
   TResetPasswordPayload,
   TUpdateProfilePayload,
   TUpdatePasswordPayload
} from "./auth.validation";
import httpStatus, { status } from "http-status";
import { AuthPermission, AuthRole, AuthStatus } from "./auth.constant";
import { comparePassword, hashPassword } from "../../utils/password";
import { configs } from "../../configs";
import type { TMulterFile } from "../../types/multer.types";
import uploadFileIntoCloudinary, {
   uploadMultipleFilesIntoCloudinary,
} from "../../utils/upload-file-into-cloudinary";
import mongoose, { Types, type PipelineStage } from "mongoose";
import { Company } from "../Company/company.model";
import { generateUniqueCompanyCode, generateCompanySlug } from "../Company/company.utils";
import { geoLocationType } from "../Company/company.constants";
import { deleteFileByUrl } from "../../utils/delete-file-from-cloudinary";
import type { IJwtUserPayload } from "../../types";
import { createToken, verifyToken } from "../../utils";
import { emailVerificationTemplate, sendEmail, forgetPasswordTemplate } from "../../utils/send-email";
import type { IAuthDoc } from "./auth.interface";
import { document } from "pdfkit/js/page";

// ? Organization Signup
const signupIntoDB = async (
   payload: TSignupPayload,
   profileImage: TMulterFile,
   documents: TMulterFile[],
) => {
   const {
      name,
      email,
      phone,
      password,
      companyName,
      city,
      fleetSize,
      address,
      latitude,
      longitude,
      radiusKm,
      postalCode,
      note,
   } = payload;

   // * Existing Account checking:
   const existingUser = await Auth.findOne({
      $or: [{ email }, { phone }],
   });

   if (existingUser) {
      const isSameInfo =
         existingUser.email === email && existingUser.phone === phone;

      const isForEmail = existingUser.email === email;
      const isForPhone = existingUser.phone === phone;

      // Same email & phone
      if (isSameInfo) {
         switch (existingUser.status) {
            case AuthStatus.ACTIVE:
               throw new AppError(
                  httpStatus.CONFLICT,
                  t("auth.errors.accountAlreadyExists"),
               );

            case AuthStatus.PENDING:
               throw new AppError(
                  httpStatus.CONFLICT,
                  t("auth.errors.accountPendingApproval"),
               );

            case AuthStatus.BLOCKED:
               throw new AppError(
                  httpStatus.FORBIDDEN,
                  t("auth.errors.accountBlocked"),
               );

            case AuthStatus.REJECTED:
               throw new AppError(
                  httpStatus.CONFLICT,
                  t("auth.errors.accountRejectedByAdmin"),
               );
         }
      }

      // Only email exists
      if (isForEmail) {
         throw new AppError(
            httpStatus.CONFLICT,
            t("auth.errors.emailAlreadyExists"),
         );
      }

      // Only phone exists
      if (isForPhone) {
         throw new AppError(
            httpStatus.CONFLICT,
            t("auth.errors.phoneAlreadyExists"),
         );
      }
   }

   // * Duplicate company check — runs before any file uploads to fast-fail cheaply
   // Slug normalizes: "MedRide GmbH" + "10115" → "medride-gmbh--10115"
   const slug = generateCompanySlug(companyName, postalCode);
   const existingCompany = await Company.findOne({ slug });
   if (existingCompany) {
      throw new AppError(
         httpStatus.CONFLICT,
         t("auth.errors.companyAlreadyRegistered", {
            companyName,
            postalCode,
         }),
      );
   }

   console.log(documents);
   if (!documents || !Array.isArray(documents)) {
      console.log({
         isDocuments: !documents,
         isArray: !Array.isArray(documents),
      });
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("auth.errors.legalDocumentsRequired"),
      );
   }

   // ** If profile image uploaded:
   let image = null;

   if (profileImage) {
      image = await uploadFileIntoCloudinary(profileImage, "/user/profiles");
   }

   if (!image && profileImage) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("auth.errors.profileImageUploadFailed"),
      );
   }

   let newDocuments: string[] = [];

   if (documents && Array.isArray(documents)) {
      const uploadedDocuments = await uploadMultipleFilesIntoCloudinary(
         documents,
         "/company-documents",
      );
      newDocuments = uploadedDocuments as string[];
   }

   const session = await mongoose.startSession();

   try {
      await session.startTransaction();

      // ** Hashing the password:
      const passwordHash = await hashPassword(
         password,
         configs.passwordSaltRound,
      );

      // ? Create user first:
      const [user] = await Auth.create(
         [
            {
               name,
               email,
               passwordHash,
               phone,
               profileImage: image?.url as string,
               status: AuthStatus.PENDING,
               role: AuthRole.COMPANY,
            },
         ],
         {
            session,
         },
      );

      if (!user) {
         throw new AppError(
            httpStatus.BAD_REQUEST,
            t("auth.errors.createUserFailed"),
         );
      }

      const companyCode = await generateUniqueCompanyCode();

      // Prepare the company profile:
      const [company] = await Company.create(
         [
            {
               user: user?._id,
               companyName,
               companyCode,
               slug,
               city,
               fleetSize,
               address,
               serviceArea: {
                  type: geoLocationType.Point,
                  coordinates: [longitude, latitude],
               },
               documents: newDocuments as string[],
               radiusKm,
               postalCode,
               note,
            },
         ],
         {
            session,
         },
      );

      if (!company) {
         throw new AppError(
            httpStatus.BAD_REQUEST,
            t("auth.errors.createCompanyFailed"),
         );
      }

      await session.commitTransaction();

      // Generate verification token
      const verifyToken = createToken(
         {
            _id: user?._id?.toString(),
            name: user.name!,
            email: user?.email,
            phone: user?.phone!,
            profileImage: user.profileImage!,
            role: user.role!,
            status: user.status!,
         },
         configs.verifyEmailSecret,
         configs.verifyEmailExpiresIn,
      );

      // Send verification email
      const verificationLink = `${configs.frontendDomain}/verify-email?token=${verifyToken}`;
      const emailContent = emailVerificationTemplate({
         name: user.name,
         verificationLink,
      });
      await sendEmail({
         to: user.email,
         subject: "Verify Your Email",
         text: emailContent.text,
         html: emailContent.html,
      });

      return user;
   } catch (error) {
      await deleteFileByUrl(image?.url as string);
      console.log(error);
      await session.abortTransaction();
      throw error;
   } finally {
      await session.endSession();
   }
};

// ? Login:
const organizationLogin = async (payload: TLoginPayload) => {
   const { email, password } = payload;

   // ? Check is user exists ?
   const existingUser = await Auth.findOne({
      email,
   }).select("+passwordHash");

   if (!existingUser) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("auth.errors.userDoesNotExist"),
      );
   }

   // ? Match  the password:
   const isPasswordMatched = await comparePassword(
      password,
      existingUser.passwordHash,
   );
   if (!isPasswordMatched) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("auth.errors.credentialsMismatch"),
      );
   }

   // ?? Check is this user organization:
   if (existingUser?.role !== "company") {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("auth.errors.companyPortalOnly"),
      );
   }

   // ? check is user statuses ?:
   if (existingUser.status === AuthStatus.PENDING) {
      if (!existingUser.isVerified) {
         throw new AppError(
            httpStatus.FORBIDDEN,
            t("auth.errors.verifyEmailToLogin"),
         );
      }
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("auth.errors.accountPendingApproval"),
      );
   }

   if (existingUser.status === AuthStatus.BLOCKED) {
      throw new AppError(httpStatus.FORBIDDEN, t("auth.errors.accountBlocked"));
   }

   if (existingUser.status === AuthStatus.REJECTED) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("auth.errors.accountRejected"),
      );
   }

   // ?? Jwt payload:
   const jwtPayload: IJwtUserPayload = {
      _id: existingUser?._id?.toString(),
      name: existingUser.name!,
      email: existingUser?.email,
      phone: existingUser?.phone!,
      profileImage: existingUser.profileImage!,
      role: existingUser.role!,
      status: existingUser.status!,
   };

   // ?? Generate the access token and refresh token:
   const accessToken = createToken(
      jwtPayload,
      configs.accessTokenSecret,
      configs.accessTokenExpiresIn,
   );
   const refreshToken = createToken(
      jwtPayload,
      configs.refreshTokenSecret,
      configs.refreshTokenExpiresIn,
   );

   return {
      accessToken,
      refreshToken,
      email: existingUser.email,
      role: existingUser?.role,
   };
};

// ?? Admin login:
const adminLogin = async (payload: TLoginPayload) => {
   const { email, password } = payload;

   // ? Check is user exists ?
   const existingUser = await Auth.findOne({
      email,
   }).select("+passwordHash");

   if (!existingUser) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("auth.errors.userDoesNotExist"),
      );
   }

   // ? Match  the password:
   const isPasswordMatched = await comparePassword(
      password,
      existingUser.passwordHash,
   );
   if (!isPasswordMatched) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("auth.errors.credentialsMismatch"),
      );
   }

   // ?? Check is this user admin or super admin:
   if (AuthPermission?.[existingUser.role] < AuthPermission[AuthRole.ADMIN]) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("auth.errors.portalPermissionDenied"),
      );
   }

   // ? check is user statuses ?:
   if (existingUser.status === AuthStatus.PENDING) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("auth.errors.accountPendingApproval"),
      );
   }

   if (existingUser.status === AuthStatus.BLOCKED) {
      throw new AppError(httpStatus.FORBIDDEN, t("auth.errors.accountBlocked"));
   }

   if (existingUser.status === AuthStatus.REJECTED) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("auth.errors.accountRejected"),
      );
   }

   // ?? Jwt payload:
   const jwtPayload: IJwtUserPayload = {
      _id: existingUser?._id?.toString(),
      name: existingUser.name!,
      email: existingUser?.email,
      phone: existingUser?.phone!,
      profileImage: existingUser.profileImage!,
      role: existingUser.role!,
      status: existingUser.status!,
   };

   // ?? Generate the access token and refresh token:
   const accessToken = createToken(
      jwtPayload,
      configs.accessTokenSecret,
      configs.accessTokenExpiresIn,
   );
   const refreshToken = createToken(
      jwtPayload,
      configs.refreshTokenSecret,
      configs.refreshTokenExpiresIn,
   );

   return {
      accessToken,
      refreshToken,
      email: existingUser.email,
      role: existingUser?.role,
   };
};

// ?? Driver login:
const driverLogin = async (payload: TLoginPayload) => {
   const { email, password } = payload;

   // ? Check is user exists ?
   const existingUser = await Auth.findOne({
      email,
   }).select("+passwordHash");

   if (!existingUser) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("auth.errors.userDoesNotExist"),
      );
   }

   // ? Match  the password:
   const isPasswordMatched = await comparePassword(
      password,
      existingUser.passwordHash,
   );
   if (!isPasswordMatched) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("auth.errors.credentialsMismatch"),
      );
   }

   // ?? Check is this user driver?:
   if (AuthPermission?.[existingUser.role] < AuthPermission[AuthRole.DRIVER]) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("auth.errors.portalPermissionDenied"),
      );
   }

   // ? check is user statuses ?:
   if (existingUser.status === AuthStatus.PENDING) {
      if (!existingUser.isVerified) {
         throw new AppError(
            httpStatus.FORBIDDEN,
            t("auth.errors.verifyEmailToLogin"),
         );
      }
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("auth.errors.accountPendingApproval"),
      );
   }

   if (existingUser.status === AuthStatus.BLOCKED) {
      throw new AppError(httpStatus.FORBIDDEN, t("auth.errors.accountBlocked"));
   }

   if (existingUser.status === AuthStatus.REJECTED) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("auth.errors.accountRejected"),
      );
   }

   // ?? Jwt payload:
   const jwtPayload: IJwtUserPayload = {
      _id: existingUser?._id?.toString(),
      name: existingUser.name!,
      email: existingUser?.email,
      phone: existingUser?.phone!,
      profileImage: existingUser.profileImage!,
      role: existingUser.role!,
      status: existingUser.status!,
   };

   // ?? Generate the access token and refresh token:
   const accessToken = createToken(
      jwtPayload,
      configs.accessTokenSecret,
      configs.accessTokenExpiresIn,
   );
   const refreshToken = createToken(
      jwtPayload,
      configs.refreshTokenSecret,
      configs.refreshTokenExpiresIn,
   );

   return {
      accessToken,
      refreshToken,
      email: existingUser.email,
      role: existingUser?.role,
   };
};

// ?? Get profile From Db:
const getProfileFromDB = async (user: IAuthDoc) => {
   console.log(user);
   const pipeline: PipelineStage[] = [
      {
         $match: {
            _id: user?._id,
         },
      },
      {
         $project: {
            passwordHash: 0,
         },
      },
   ];

   const lookupCollection =
      user.role === AuthRole.COMPANY
         ? "companies"
         : user.role === AuthRole.DRIVER
            ? "drivers"
            : null;

   if (lookupCollection) {
      pipeline.push({
         $lookup: {
            from: lookupCollection,
            localField: "_id",
            foreignField: "user",
            as: "profileDetails",
         },
      });

      pipeline.push({
         $unwind: {
            path: "$profileDetails",
            preserveNullAndEmptyArrays: true,
         },
      });
   }
   pipeline.push({
      $unwind: {
         path: "$profileDetails",
         preserveNullAndEmptyArrays: true,
      },
   });

   const projection: Record<string, unknown> = {
      _id: 0,
      userId: "$_id",
      name: "$name",
      email: "$email",
      phone: "$phone",
      profileImage: {
         $ifNull: ["$profileImage", null],
      },
      role: "$role",
      status: "$status",
      isVerified: "$isVerified",
      createdAt: "$createdAt",
      updatedAt: "$updatedAt",
   };

   if (user.role === AuthRole.DRIVER) {
      projection["vehicleDetails"] = {
         $ifNull: ["$profileDetails.vehicleDetails", null],
      };

      projection["driverCompanyId"] = {
         $ifNull: ["$profileDetails.company", null],
      };
   }

   if (user.role === AuthRole.COMPANY) {
      projection["companyCode"] = {
         $ifNull: ["$profileDetails.companyCode", null],
      };

      projection["companyName"] = {
         $ifNull: ["$profileDetails.companyName", null],
      };
      projection["city"] = {
         $ifNull: ["$profileDetails.city", null],
      };
      projection["address"] = {
         $ifNull: ["$profileDetails.address", null],
      };
      projection["serviceArea"] = {
         $ifNull: ["$profileDetails.serviceArea", null],
      };
      projection["radiusKm"] = {
         $ifNull: ["$profileDetails.radiusKm", 0],
      };
      projection["fleetSize"] = {
         $ifNull: ["$profileDetails.fleetSize", 0],
      };
      projection["note"] = {
         $ifNull: ["$profileDetails.note", null],
      };
   }

   pipeline.push({
      $project: projection,
   });

   const profile = await Auth.aggregate(pipeline);

   console.dir(pipeline, { depth: Infinity });
   if (!profile?.[0]) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("auth.errors.profileNotFound"),
      );
   }
   return profile?.[0];
};

// ? Verify Email:
const verifyEmail = async (token: string) => {
   // 1. Verify the token
   const decoded = verifyToken(token, configs.verifyEmailSecret);

   // 2. Find the user
   const user = await Auth.findById(decoded._id);
   if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, t("auth.errors.userNotFound"));
   }

   // 3. Check if already verified
   if (user.isVerified) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("auth.errors.emailAlreadyVerified"),
      );
   }

   // 4. Update the user status and isVerified flag
   user.isVerified = true;
   user.status = AuthStatus.ACTIVE;
   await user.save();

   return null;
};

// ? Resend Verification Email:
const resendVerificationEmail = async (email: string) => {
   const user = await Auth.findOne({ email });
   if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, t("auth.errors.userNotFound"));
   }

   if (user.isVerified) {
      throw new AppError(
         httpStatus.BAD_REQUEST,
         t("auth.errors.emailAlreadyVerified"),
      );
   }

   // Generate new verification token
   const verifyToken = createToken(
      {
         _id: user?._id?.toString(),
         name: user.name!,
         email: user?.email,
         phone: user?.phone!,
         profileImage: user.profileImage!,
         role: user.role!,
         status: user.status!,
      },
      configs.verifyEmailSecret,
      configs.verifyEmailExpiresIn,
   );

   // Send verification email
   const verificationLink = `${configs.frontendDomain}/verify-email?token=${verifyToken}`;
   const emailContent = emailVerificationTemplate({
      name: user.name,
      verificationLink,
   });
   await sendEmail({
      to: user.email,
      subject: "Verify Your Email",
      text: emailContent.text,
      html: emailContent.html,
   });

   return null;
};

const forgetPassword = async (payload: TForgetPasswordPayload) => {
   const user = await Auth.findOne({ email: payload.email });
   if (!user) {
      throw new AppError(
         httpStatus.NOT_FOUND,
         t("auth.errors.userWithEmailNotFound"),
      );
   }

   const resetToken = createToken(
      {
         _id: user._id.toString(),
         name: user.name!,
         email: user?.email,
         phone: user?.phone!,
         profileImage: user.profileImage!,
         role: user.role!,
         status: user.status!,
      },
      configs.verifyEmailSecret,
      "15m"
   );

   const resetLink = `${configs.frontendDomain}/reset-password?token=${resetToken}`;
   const emailContent = forgetPasswordTemplate({
      name: user.name,
      resetLink,
   });

   await sendEmail({
      to: user.email,
      subject: "Reset your password",
      text: emailContent.text,
      html: emailContent.html,
   });

   return null;
};

const resetPassword = async (payload: TResetPasswordPayload) => {
   const decoded = verifyToken(payload.token, configs.verifyEmailSecret) as any;

   const user = await Auth.findById(decoded._id);
   if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, t("auth.errors.userNotFound"));
   }

   const passwordHash = await hashPassword(payload.password, configs.passwordSaltRound);

   user.passwordHash = passwordHash;
   user.passwordChangedAt = new Date();
   await user.save();

   return null;
};

const updateProfile = async (
   userContext: IAuthDoc,
   payload: TUpdateProfilePayload,
   profileImage?: TMulterFile
) => {
   const user = await Auth.findById(userContext._id);
   if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, t("auth.errors.userNotFound"));
   }

   if (payload.name) user.name = payload.name;
   if (payload.phone) user.phone = payload.phone;

   if (profileImage) {
      const image = await uploadFileIntoCloudinary(profileImage, "/user/profiles");
      if (image) {
         if (user.profileImage) {
            try {
               await deleteFileByUrl(user.profileImage);
            } catch (err) {
               console.log("Failed to delete old profile image", err);
            }
         }
         user.profileImage = image.url as string;
      }
   }

   await user.save();
   return user;
};

const updatePassword = async (
   userContext: IAuthDoc,
   payload: TUpdatePasswordPayload
) => {
   const user = await Auth.findById(userContext._id).select("+passwordHash");
   if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, t("auth.errors.userNotFound"));
   }

   const isPasswordMatch = await comparePassword(payload.oldPassword, user.passwordHash);
   if (!isPasswordMatch) {
      throw new AppError(
         httpStatus.FORBIDDEN,
         t("auth.errors.oldPasswordMismatch"),
      );
   }

   const newPasswordHash = await hashPassword(payload.newPassword, configs.passwordSaltRound);

   user.passwordHash = newPasswordHash;
   user.passwordChangedAt = new Date();
   await user.save();

   return null;
};

export const AuthServices = {
   signupIntoDB,
   organizationLogin,
   adminLogin,
   driverLogin,
   getProfileFromDB,
   verifyEmail,
   resendVerificationEmail,
   forgetPassword,
   resetPassword,
   updateProfile,
   updatePassword,
};
