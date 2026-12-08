import { z, ZodIssueCode } from "zod";
import { t } from "../../locale";
import { resolveFieldName, type FieldNameResolver } from "./string";

export const requiredEmail = (
   fieldName: FieldNameResolver = () => t("validation.defaults.email"),
) =>
   z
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
      })
      .email({
         error: () =>
            t("validation.email.invalid", {
               field: resolveFieldName(fieldName),
            }),
      });
