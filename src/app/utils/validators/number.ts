import { z, ZodIssueCode } from "zod";
import { t } from "../../locale";
import { resolveFieldName, type FieldNameResolver } from "./string";

/**
 * Required number (coerces string to number)
 */
export const requiredNumber = (
   fieldName: FieldNameResolver = () => t("validation.defaults.value"),
) =>
   z.coerce
      .number({
         error: (issue) => {
            if (
               issue.code === ZodIssueCode.invalid_type &&
               issue.input === undefined
            ) {
               return t("validation.common.required", {
                  field: resolveFieldName(fieldName),
               });
            }
            if (issue.code === ZodIssueCode.invalid_type) {
               return t("validation.number.mustBeNumber", {
                  field: resolveFieldName(fieldName),
               });
            }
            return undefined;
         },
      })
      .refine((v) => !Number.isNaN(v), {
         error: () =>
            t("validation.number.mustBeValid", {
               field: resolveFieldName(fieldName),
            }),
      });

/**
 * Positive number (> 0)
 */
export const positiveNumber = (
   fieldName: FieldNameResolver = () => t("validation.defaults.value"),
) =>
   requiredNumber(fieldName).positive({
      error: () =>
         t("validation.number.mustBePositive", {
            field: resolveFieldName(fieldName),
         }),
   });

/**
 * Integer number (no decimals)
 */
export const integerNumber = (
   fieldName: FieldNameResolver = () => t("validation.defaults.value"),
) =>
   requiredNumber(fieldName).int({
      error: () =>
         t("validation.number.mustBeInteger", {
            field: resolveFieldName(fieldName),
         }),
   });

/**
 * Positive integer (>0 and no decimals)
 */
export const positiveInt = (
   fieldName: FieldNameResolver = () => t("validation.defaults.value"),
) =>
   integerNumber(fieldName).positive({
      error: () =>
         t("validation.number.mustBePositiveInt", {
            field: resolveFieldName(fieldName),
         }),
   });

/**
 * Inclusive range number
 */
export const rangedNumber = (
   fieldName: FieldNameResolver = () => t("validation.defaults.value"),
   min: number,
   max: number,
) =>
   requiredNumber(fieldName)
      .min(min, {
         error: () =>
            t("validation.number.min", {
               field: resolveFieldName(fieldName),
               min,
            }),
      })
      .max(max, {
         error: () =>
            t("validation.number.max", {
               field: resolveFieldName(fieldName),
               max,
            }),
      });

/**
 * Optional number
 */
export const optionalNumber = (
   fieldName: FieldNameResolver = () => t("validation.defaults.value"),
) =>
   z.coerce
      .number({
         error: () =>
            t("validation.number.mustBeNumber", {
               field: resolveFieldName(fieldName),
            }),
      })
      .optional();

/**
 * Optional positive number
 */
export const optionalPositive = (
   fieldName: FieldNameResolver = () => t("validation.defaults.value"),
) =>
   optionalNumber(fieldName).refine((v) => v === undefined || v > 0, {
      error: () =>
         t("validation.number.mustBePositiveOptional", {
            field: resolveFieldName(fieldName),
         }),
   });
