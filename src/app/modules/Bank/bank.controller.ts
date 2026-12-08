import httpStatus from "http-status";
import { catchAsync, getUserFromRequest, sendResponse } from "../../utils";
import { BankServices } from "./bank.services";
import { getCurrentLocale, t } from "../../locale";

const create = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const payload = req.body;

   const result = await BankServices.createIntoDB(user, payload);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.CREATED,
      message: t("bank.success.created", undefined, locale),
      data: result,
   });
});

const update = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);
   const payload = req.body;

   const result = await BankServices.updateInDB(user, payload);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("bank.success.updated", undefined, locale),
      data: result,
   });
});

const getMyBank = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const user = await getUserFromRequest(req);

   const result = await BankServices.getFromDB(user);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("bank.success.retrieved", undefined, locale),
      data: result,
   });
});

const getPublicBankByCompanyId = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const { companyId } = req.params;

   const result = await BankServices.getPublicBankByCompanyId(companyId as string);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.OK,
      message: t("bank.success.publicRetrieved", undefined, locale),
      data: result,
   });
});

export const BankController = {
   create,
   update,
   getMyBank,
   getPublicBankByCompanyId,
};
