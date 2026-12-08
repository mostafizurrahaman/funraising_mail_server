import { z, type ZodObject } from "zod";
import { getCurrentLocale, runWithLocale } from "../locale";
import { catchAsync } from "../utils";

export const validateRequest = (schema: ZodObject) => {
   return catchAsync(async (req, res, next) => {
      const locale = req.locale ?? getCurrentLocale();
      const localeError =
         locale === "en"
            ? z.locales.en().localeError
            : z.locales.de().localeError;

      const { data, success, error } = await runWithLocale(locale, () =>
         schema.safeParseAsync(
            {
               body: req.body,
               params: req.params,
               query: req.query,
               cookies: req.cookies,
            },
            { error: localeError },
         ),
      );

      if (success) {
         if (data.body) {
            req.body = data.body;
         }

         if (data.cookies) {
            req.cookies = data.cookies;
         }

         next();
      } else {
         next(error);
      }
   });
};
