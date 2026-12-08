import httpStatus from "http-status";
import { catchAsync, sendResponse } from "../../utils";
import { TransactionServices } from "./transaction.services";
import { getCurrentLocale, t } from "../../locale";

const create = catchAsync(async (req, res) => {
   const locale = req.locale ?? getCurrentLocale();
   const payload = req.body;

   await TransactionServices.createIntoDB(payload);

   sendResponse(res, {
      success: true,
      statusCode: httpStatus.CREATED,
      message: t("transaction.success.created", undefined, locale),
      data: null,
   });
});

export const TransactionController = {
   create,
};
