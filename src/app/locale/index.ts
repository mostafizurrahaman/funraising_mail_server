import { AsyncLocalStorage } from "async_hooks";
import deJson from "./de.json";
import enJson from "./en.json";

export type Locale = "de" | "en";
export const DEFAULT_LOCALE: Locale = "de";
const SUPPORTED_LOCALES: readonly Locale[] = ["de", "en"];

type DeepTranslationSchema<T> = {
   [K in keyof T]: T[K] extends string
      ? string
      : T[K] extends Record<string, unknown>
        ? DeepTranslationSchema<T[K]>
        : never;
};

type NestedKeyOf<T> = {
   [K in keyof T & string]: T[K] extends string
      ? K
      : T[K] extends Record<string, unknown>
        ? `${K}.${NestedKeyOf<T[K]>}`
        : never;
}[keyof T & string];

export type TranslationDictionary = DeepTranslationSchema<typeof deJson>;
export type TranslationKey = NestedKeyOf<typeof deJson>;
export type TranslationParams = Record<string, string | number>;

const de: TranslationDictionary = deJson;
const en: TranslationDictionary = enJson;

const dictionaries: Record<Locale, TranslationDictionary> = {
   de,
   en,
};

export const localeStorage = new AsyncLocalStorage<Locale>();

export const runWithLocale = <T>(locale: Locale, fn: () => T): T => {
   return localeStorage.run(locale, fn);
};

export const getCurrentLocale = (): Locale => {
   return localeStorage.getStore() ?? DEFAULT_LOCALE;
};

export const parseAcceptLanguage = (header?: string | string[]): Locale => {
   const raw = Array.isArray(header) ? header.join(",") : header;
   if (!raw || typeof raw !== "string") {
      return DEFAULT_LOCALE;
   }

   const trimmed = raw.trim();
   if (!trimmed) {
      return DEFAULT_LOCALE;
   }

   interface Candidate {
      tag: string;
      q: number;
      index: number;
   }

   const candidates: Candidate[] = [];
   const excluded = new Set<Locale>();
   const parts = trimmed.split(",");

   for (let i = 0; i < parts.length; i++) {
      const part = parts[i]?.trim();
      if (!part) continue;

      const segments = part.split(";").map((s) => s.trim());
      const rawTag = segments[0]?.toLowerCase() ?? "";
      const tag = rawTag.replace(/_/g, "-");
      if (!tag) continue;

      let q = 1.0;
      let validQ = true;
      for (let j = 1; j < segments.length; j++) {
         const seg = segments[j];
         if (!seg) continue;
         if (/^q\s*=/i.test(seg)) {
            const match = /^q\s*=\s*(0(?:\.[0-9]+)?|1(?:\.0+)?)$/i.exec(seg);
            if (!match || match[1] === undefined) {
               validQ = false;
               break;
            }
            const parsed = Number.parseFloat(match[1]);
            if (!Number.isFinite(parsed) || parsed < 0 || parsed > 1) {
               validQ = false;
               break;
            }
            q = parsed;
         }
      }

      if (!validQ) continue;

      const primary = tag.split("-")[0];
      if (q === 0) {
         if (primary === "de" || primary === "en") {
            excluded.add(primary);
         }
         continue;
      }

      candidates.push({ tag, q, index: i });
   }

   if (candidates.length === 0) {
      return DEFAULT_LOCALE;
   }

   candidates.sort((a, b) => {
      if (b.q !== a.q) return b.q - a.q;
      return a.index - b.index;
   });

   for (const candidate of candidates) {
      const primary = candidate.tag.split("-")[0];
      if ((primary === "de" || primary === "en") && !excluded.has(primary)) {
         return primary;
      }
      if (candidate.tag === "*") {
         return (
            SUPPORTED_LOCALES.find((loc) => !excluded.has(loc)) ??
            DEFAULT_LOCALE
         );
      }
   }

   return DEFAULT_LOCALE;
};

const resolvePath = (
   dict: TranslationDictionary,
   key: string,
): string | undefined => {
   const parts = key.split(".");
   let current: unknown = dict;

   for (const part of parts) {
      if (
         current === null ||
         typeof current !== "object" ||
         !Object.prototype.hasOwnProperty.call(current, part)
      ) {
         return undefined;
      }
      current = (current as Record<string, unknown>)[part];
   }

   return typeof current === "string" ? current : undefined;
};

const interpolate = (template: string, params?: TranslationParams): string => {
   if (!params) return template;
   return template.replace(
      /\{\{(\w+)\}\}|\{(\w+)\}/g,
      (full, dblKey?: string, sglKey?: string) => {
         const k = dblKey ?? sglKey;
         if (!k || !Object.prototype.hasOwnProperty.call(params, k)) {
            return full;
         }
         const val = params[k];
         return val !== undefined ? String(val) : full;
      },
   );
};

export const t = (
   key: TranslationKey,
   params?: TranslationParams,
   locale?: Locale,
): string => {
   const activeLocale = locale ?? getCurrentLocale();
   const template =
      resolvePath(dictionaries[activeLocale], key) ??
      resolvePath(dictionaries[DEFAULT_LOCALE], key) ??
      key;

   return interpolate(template, params);
};
