/**
 * Analytics consent primitives shared by the banner, the footer settings
 * button and the cookie policy page. Everything here is pure or receives an
 * injected storage, so it can run without a DOM.
 */

/** Versioned key so a future consent model can migrate without guessing. */
export const CONSENT_STORAGE_KEY = "alva.analytics-consent.v1";

/** Opening the banner again from a settings button. */
export const CONSENT_OPEN_EVENT = "alva:consent-open";

export type ConsentDecision = "granted" | "denied";

/** Minimal slice of the Storage API used by the consent helpers. */
export type ConsentStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

/** Only the two explicit decisions count; anything else is "no decision". */
export function parseConsent(
  value: string | null | undefined
): ConsentDecision | null {
  return value === "granted" || value === "denied" ? value : null;
}

export function readConsent(
  storage: ConsentStorage | null | undefined
): ConsentDecision | null {
  if (!storage) return null;

  try {
    return parseConsent(storage.getItem(CONSENT_STORAGE_KEY));
  } catch {
    // Storage can be blocked (private mode, site data restrictions).
    return null;
  }
}

export function writeConsent(
  storage: ConsentStorage | null | undefined,
  decision: ConsentDecision
): void {
  if (!storage) return;

  try {
    storage.setItem(CONSENT_STORAGE_KEY, decision);
  } catch {
    // The choice still applies to the current page view.
  }
}

/**
 * Google Analytics 4 writes `_ga` and `_ga_<container-id>`. Other cookies,
 * such as next-intl's NEXT_LOCALE, are not analytics cookies.
 */
export function isAnalyticsCookieName(name: string): boolean {
  return name === "_ga" || name.startsWith("_ga_");
}
