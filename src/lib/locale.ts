import {hasLocale} from "next-intl";
import {notFound} from "next/navigation";
import {routing} from "@/i18n/routing";
import type {Locale} from "@/content/types";

/** Validates a `[locale]` route param and narrows it to a supported locale. */
export function resolveLocale(value: string): Locale {
  if (!hasLocale(routing.locales, value)) {
    notFound();
  }

  return value;
}

/** Internal route keys from `routing.pathnames` (e.g. "/cookie-policy"). */
export type AppPathname = keyof typeof routing.pathnames;

/**
 * Maps a pathname to its internal route key so next-intl can localize it.
 *
 * next-intl's `usePathname()` is not stable across renders: during static
 * rendering of a non-default locale it returns the unmatched route with a
 * trailing slash (e.g. "/cookie-policy/" for /es/politica-de-cookies/), which
 * is not a key of `routing.pathnames`, so `<Link locale="es">` renders the
 * untranslated "/es/cookie-policy/" (an extra redirect). On the client it
 * returns the key ("/cookie-policy"). Normalizing removes the trailing slash
 * and also accepts a localized slug.
 *
 * Unknown paths (catch-all 404) are returned without the trailing slash:
 * next-intl passes them through unchanged, as before.
 */
export function toInternalPathname(pathname: string | null | undefined): AppPathname {
  if (!pathname) return "/";

  const path = pathname.replace(/\/+$/, "") || "/";

  for (const [key, value] of Object.entries(routing.pathnames)) {
    const localized: string[] = typeof value === "string" ? [value] : Object.values(value);
    if (key === path || localized.includes(path)) {
      return key as AppPathname;
    }
  }

  return path as AppPathname;
}
