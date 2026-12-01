import {en} from "./en";
import {es} from "./es";
import overrides from "./overrides.json";
import {applyOverrides} from "./overrides";
import type {Locale, SiteContent} from "./types";

/** Base copy written in code. The admin panel edits only `overrides.json`. */
export const baseContent: Record<Locale, SiteContent> = {en, es};

export const siteContent: Record<Locale, SiteContent> = {
  en: applyOverrides(en, (overrides as Record<string, Record<string, string>>).en ?? {}),
  es: applyOverrides(es, (overrides as Record<string, Record<string, string>>).es ?? {})
};

export function getSiteContent(locale: Locale): SiteContent {
  return siteContent[locale];
}
