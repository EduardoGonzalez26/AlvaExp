import {isAnalyticsCookieName} from "./consent";
import {isSiteIndexable} from "./indexing";

/** GA4 measurement IDs: "G-" followed by uppercase letters and digits. */
const MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]+$/;

/** GTM container IDs: "GTM-" followed by uppercase letters and digits. */
const GTM_ID_PATTERN = /^GTM-[A-Z0-9]+$/;

const GA_SCRIPT_URL = "https://www.googletagmanager.com/gtag/js";
const GA_SCRIPT_SELECTOR = 'script[src*="googletagmanager.com/gtag/js"]';
const GTM_SCRIPT_URL = "https://www.googletagmanager.com/gtm.js";
const GTM_SCRIPT_SELECTOR = 'script[src*="googletagmanager.com/gtm.js"]';

/**
 * Default Consent Mode state. Analytics (and every advertising signal) starts
 * denied; the visitor opts in from the banner. Advertising signals stay denied
 * because this site only enables analytics.
 */
const DENIED_CONSENT = {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied"
} as const;

type Gtag = (...args: unknown[]) => void;

// Module state scopes the setup, the config command and the consent update to
// one page load.
let started = false;
let configured = false;
let granted = false;
let gtmStarted = false;

/**
 * Reads and validates NEXT_PUBLIC_GA_MEASUREMENT_ID (or a supplied value).
 * Missing, blank, "UA-..." and any value that does not match `G-...` return
 * null. Surrounding whitespace is ignored.
 */
export function getGaMeasurementId(
  value: string | null | undefined = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID
): string | null {
  const id = value?.trim();

  return id && MEASUREMENT_ID_PATTERN.test(id) ? id : null;
}

/**
 * Reads and validates NEXT_PUBLIC_GTM_ID (or a supplied value). Missing,
 * blank and any value that does not match `GTM-...` return null. Surrounding
 * whitespace is ignored.
 */
export function getGtmId(
  value: string | null | undefined = process.env.NEXT_PUBLIC_GTM_ID
): string | null {
  const id = value?.trim();

  return id && GTM_ID_PATTERN.test(id) ? id : null;
}

/**
 * Analytics exists only on an indexable site with a valid GA4 measurement ID
 * or a valid GTM container ID.
 * Staging (SITE_INDEXABLE !== "true") never renders the banner or loads GA.
 */
export function isAnalyticsEnabled(): boolean {
  return (
    isSiteIndexable() &&
    (getGaMeasurementId() !== null || getGtmId() !== null)
  );
}

/**
 * Queues gtag commands the way the official snippet does: gtag.js expects the
 * array-like `arguments` object, not a real array. Pushing an array leaves
 * `consent`, `config` and `event` unprocessed (no g/collect requests).
 */
export function createGtag(dataLayer: unknown[]): Gtag {
  return function gtag() {
    // eslint-disable-next-line prefer-rest-params -- gtag.js requires the array-like arguments object.
    dataLayer.push(arguments as unknown as unknown[]);
  };
}

/** Creates the command queue and the gtag helper exactly once. */
function ensureGtag(): Gtag {
  const dataLayer = (window.dataLayer = window.dataLayer ?? []);
  window.gtag = window.gtag ?? createGtag(dataLayer);

  return window.gtag;
}

/** Injects gtag.js once; a later accept after a revoke reuses the script. */
function loadGtagScript(measurementId: string): void {
  if (document.querySelector(GA_SCRIPT_SELECTOR)) return;

  const script = document.createElement("script");
  script.async = true;
  script.src = `${GA_SCRIPT_URL}?id=${encodeURIComponent(measurementId)}`;
  document.head.appendChild(script);
}

/**
 * Loads GTM once, after consent. The `gtm.js` dataLayer message tells the
 * container to start, exactly as the official snippet does; it is pushed only
 * alongside the script so a later accept never duplicates it.
 */
function loadGtmScript(gtmId: string): void {
  if (gtmStarted || document.querySelector(GTM_SCRIPT_SELECTOR)) return;

  const dataLayer = (window.dataLayer = window.dataLayer ?? []);
  dataLayer.push({"gtm.start": Date.now(), event: "gtm.js"});
  gtmStarted = true;

  const script = document.createElement("script");
  script.async = true;
  script.src = `${GTM_SCRIPT_URL}?id=${encodeURIComponent(gtmId)}`;
  document.head.appendChild(script);
}

/**
 * Applies an accepted consent for GA4, GTM or both. The first call establishes
 * Consent Mode (default denied) and marks the page load; `analytics_storage`
 * is only updated when the decision actually changes, so accepting again never
 * duplicates the scripts or the initial page_view. GA4 is configured directly
 * (enhanced measurement owns page_view); GTM is loaded without any GA4 tag.
 */
export function grantAnalyticsConsent(
  measurementId: string | null,
  gtmId: string | null
): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const id = getGaMeasurementId(measurementId);
  const containerId = getGtmId(gtmId);

  if (!id && !containerId) return;

  const gtag = ensureGtag();

  if (!started) {
    gtag("consent", "default", DENIED_CONSENT);
    gtag("js", new Date());
    started = true;
  }

  if (!granted) {
    gtag("consent", "update", {analytics_storage: "granted"});
    granted = true;
  }

  if (id) {
    if (!configured) {
      // No manual page_view: GA4 enhanced measurement follows App Router
      // history changes on its own.
      gtag("config", id);
      configured = true;
    }

    loadGtagScript(id);
  }

  if (containerId) {
    loadGtmScript(containerId);
  }
}

/**
 * Withdraws analytics consent (also for GTM) and expires the GA cookies, both
 * for the current host and for its cookie domain without "www".
 */
export function revokeAnalyticsConsent(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  if (window.gtag) {
    window.gtag("consent", "update", DENIED_CONSENT);
    granted = false;
  }

  expireAnalyticsCookies();
}

function expireAnalyticsCookies(): void {
  const host = window.location.hostname.replace(/^www\./, "");
  const domains: (string | null)[] = [null];

  if (host) domains.push(`.${host}`);

  const names = new Set(
    document.cookie
      .split(";")
      .map((entry) => entry.trim().split("=")[0] ?? "")
      .filter(isAnalyticsCookieName)
  );

  for (const name of names) {
    for (const domain of domains) {
      const domainPart = domain ? `; domain=${domain}` : "";
      document.cookie = `${name}=; Max-Age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domainPart}`;
    }
  }
}
