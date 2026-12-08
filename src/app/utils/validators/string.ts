import { z, ZodIssueCode } from "zod";
import { URL_REGEX } from "../../constants";
import mongoose from "mongoose";
import { t } from "../../locale";

export type FieldNameResolver = string | (() => string);

export const resolveFieldName = (fieldName: FieldNameResolver): string =>
   typeof fieldName === "function" ? fieldName() : fieldName;

/**
 * Creates a required string schema.
 *
 * The field:
 *   - must be present (not undefined),
 *   - must be a string,
 *   - is trimmed,
 *   - must not be empty after trimming.
 *
 * @param {FieldNameResolver} fieldName - The display name of the field for errors.
 * @returns {import('zod').ZodEffects<import('zod').ZodString>} Zod string schema
 */
export const requiredString = (
   fieldName: FieldNameResolver = () => t("validation.defaults.field"),
) => {
   return z
      .string({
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
               return t("validation.string.mustBeString", {
                  field: resolveFieldName(fieldName),
               });
            }
            return undefined;
         },
      })
      .trim()
      .min(1, {
         error: () =>
            t("validation.string.cannotBeEmpty", {
               field: resolveFieldName(fieldName),
            }),
      });
};

/**
 * Creates an optional string schema.
 *
 * The field:
 *   - may be undefined,
 *   - if provided, must be a string,
 *   - is trimmed,
 *   - if not undefined, must not be empty.
 *
 * @param {FieldNameResolver} fieldName - The display name of the field for errors.
 * @returns {import('zod').ZodOptional<import('zod').ZodEffects<import('zod').ZodString>>} Optional Zod string schema
 */
export const optionalString = (
   fieldName: FieldNameResolver = () => t("validation.defaults.field"),
) =>
   z
      .string({
         error: (issue) => {
            if (
               issue.code === ZodIssueCode.invalid_type &&
               issue.input === undefined
            ) {
               return undefined;
            }

            if (issue.code === ZodIssueCode.invalid_type) {
               return t("validation.string.mustBeString", {
                  field: resolveFieldName(fieldName),
               });
            }
            return undefined;
         },
      })
      .trim()
      .min(1, {
         error: () =>
            t("validation.string.cannotBeEmpty", {
               field: resolveFieldName(fieldName),
            }),
      })
      .optional();

/**
 * Creates a nullable string schema.
 *
 * The field:
 *   - can be null,
 *   - if not null, must be a non-empty trimmed string.
 *
 * @param {FieldNameResolver} fieldName - The display name of the field for errors.
 * @returns {import('zod').ZodNullable<import('zod').ZodEffects<import('zod').ZodString>>} Nullable Zod string schema
 */
export const nullableString = (
   fieldName: FieldNameResolver = () => t("validation.defaults.field"),
) =>
   z
      .string({
         error: () =>
            t("validation.string.mustBeString", {
               field: resolveFieldName(fieldName),
            }),
      })
      .trim()
      .min(1, {
         error: () =>
            t("validation.string.cannotBeEmpty", {
               field: resolveFieldName(fieldName),
            }),
      })
      .nullable();

/**
 * Creates an optional and nullable string schema.
 *
 * The field:
 *   - may be undefined or null,
 *   - if provided and not null, must be a non-empty trimmed string.
 *
 * @param {FieldNameResolver} fieldName - The display name of the field for errors.
 * @returns {import('zod').ZodNullable<import('zod').ZodOptional<import('zod').ZodEffects<import('zod').ZodString>>>}
 */
export const optionalNullableString = (
   fieldName: FieldNameResolver = () => t("validation.defaults.field"),
) =>
   z
      .string({
         error: () =>
            t("validation.string.mustBeString", {
               field: resolveFieldName(fieldName),
            }),
      })
      .trim()
      .min(1, {
         error: () =>
            t("validation.string.cannotBeEmpty", {
               field: resolveFieldName(fieldName),
            }),
      })
      .optional()
      .nullable();

/**
 * URL string validator with regex
 *
 * Acceptable formats:
 * - http://example.com
 * - https://www.example.org/path?query=1
 * - includes optional www, paths, query, fragment
 *
 * @param {FieldNameResolver} fieldName - Name used in error messages
 */
export const urlString = (
   fieldName: FieldNameResolver = () => t("validation.defaults.url"),
) =>
   z
      .string({
         error: (issue) => {
            // Type not string or undefined
            if (issue.code === ZodIssueCode.invalid_type) {
               return t("validation.string.mustBeString", {
                  field: resolveFieldName(fieldName),
               });
            }
            return undefined;
         },
      })
      .trim()
      .regex(URL_REGEX, {
         error: () =>
            t("validation.string.invalidUrl", {
               field: resolveFieldName(fieldName),
            }),
      });

export const requiredMongooseId = (fieldName: FieldNameResolver) => {
   return z
      .string({
         error: (issue) => {
            if (
               issue.code === ZodIssueCode.invalid_type &&
               issue.input === undefined
            ) {
               return t("validation.common.required", {
                  field: resolveFieldName(fieldName),
               });
            }
            return t("validation.string.mustBeString", {
               field: resolveFieldName(fieldName),
            });
         },
      })
      .refine((value) => mongoose.isValidObjectId(value), {
         error: () =>
            t("validation.string.invalidObjectId", {
               field: resolveFieldName(fieldName),
            }),
      });
};
