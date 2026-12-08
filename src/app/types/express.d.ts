import type { IAuthDoc } from "../modules/Auth/auth.interface";
import type { Locale } from "../locale";

declare global {
   namespace Express {
      interface Request {
         user: IAuthDoc;
         locale?: Locale;
      }
   }
}

export {};
