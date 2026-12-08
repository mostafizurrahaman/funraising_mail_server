import { z, ZodIssueCode } from "zod";
import { t } from "../../locale";
import { resolveFieldName, type FieldNameResolver } from "./string";

/**
 * Simple string enum validator.
 *
 * Accepts only one of the exact allowed values.
 * @param values - The tuple of allowed enum strings
 * @param fieldName - Field name for error messages
 */
export const enumString = <T extends readonly string[]>(
   values: T,
   fieldName: FieldNameResolver = () => t("validation.defaults.value"),
) =>
   z.enum(values, {
      error: (issue) => {
         if (issue.code === ZodIssueCode.invalid_value) {
            return {
               message: t("validation.enum.mustBeOneOf", {
                  field: resolveFieldName(fieldName),
                  values: values.join(", "),
               }),
            };
         }
         return {
            message: t("validation.enum.mustBeValidString", {
               field: resolveFieldName(fieldName),
            }),
         };
      },
   });

/**
 * Simple string enum validator.
 *
 * Accepts only one of the exact allowed values.
 * @param values - The tuple of allowed enum strings
 * @param fieldName - Field name for error messages
 */
export const optionalEnumString = <T extends readonly string[]>(
   values: T,
   fieldName: FieldNameResolver = () => t("validation.defaults.value"),
) => enumString(values, fieldName).optional();

/**
 * Simple string enum validator.
 *
 * Accepts only one of the exact allowed values.
 * @param values - The tuple of allowed enum strings
 * @param fieldName - Field name for error messages
 */
export const nullableEnumString = <T extends readonly string[]>(
   values: T,
   fieldName: FieldNameResolver = () => t("validation.defaults.value"),
) => enumString(values, fieldName).nullable();
