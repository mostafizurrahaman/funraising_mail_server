import { z, ZodIssueCode } from "zod";
import { t } from "../../locale";
import { resolveFieldName, type FieldNameResolver } from "./string";

/**
 * Required date validator
 * Accepts Date objects or ISO date strings (coerces to Date).
 * @param fieldName - Name used in error messages
 */
export const requiredDate = (
   fieldName: FieldNameResolver = () => t("validation.defaults.value"),
) =>
   z.preprocess(
      (val) => {
         if (typeof val === "string" || typeof val === "number") {
            const d = new Date(val);
            return isNaN(d.getTime()) ? val : d;
         }
         return val;
      },
      z.date({
         error: (issue) =>
            issue.code === ZodIssueCode.invalid_type &&
            issue.input === undefined
               ? t("validation.common.required", {
                    field: resolveFieldName(fieldName),
                 })
               : t("validation.date.mustBeValid", {
                    field: resolveFieldName(fieldName),
                 }),
      }),
   );

/**
 * Optional date validator
 * Accepts Date object or ISO string; allows undefined.
 */
export const optionalDate = (
   fieldName: FieldNameResolver = () => t("validation.defaults.value"),
) => requiredDate(fieldName).optional();

/**
 * Optional + Nullable date validator
 */
export const optionalNullableDate = (
   fieldName: FieldNameResolver = () => t("validation.defaults.value"),
) => requiredDate(fieldName).optional().nullable();
