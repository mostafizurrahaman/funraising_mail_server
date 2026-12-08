import type { RequestHandler } from "express";
import { parseAcceptLanguage, runWithLocale } from "../locale";

export const localeMiddleware: RequestHandler = (req, _res, next) => {
   const locale = parseAcceptLanguage(req.headers["accept-language"]);
   req.locale = locale;
   runWithLocale(locale, () => next());
};
