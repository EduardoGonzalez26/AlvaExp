import {isAnalyticsCookieName} from "./consent";
import {isSiteIndexable} from "./indexing";

/** GA4 measurement IDs: "G-" followed by uppercase letters and digits. */
const MEASUREMENT_ID_PATTERN = /^G-[A-Z0-9]+$/;

const GA_SCRIPT_URL = "https://www.googletagmanager.com/gtag/js";
const GA_SCRIPT_SELECTOR = 'script[src*="googletagmanager.com/gtag/js"]';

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

// Module state scopes the setup and the config command to one page load.
let started = false;
let configured = false;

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
 * Analytics exists only on an indexable site with a valid measurement ID.
 * Staging (SITE_INDEXABLE !== "true") never renders the banner or loads GA.
 */
export function isAnalyticsEnabled(): boolean {
  return isSiteIndexable() && getGaMeasurementId() !== null;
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
 * Applies an accepted consent. The first call establishes Consent Mode
 * (default denied), marks the page load and queues the config command; later
 * calls only update analytics_storage, so accepting again never duplicates
 * the script or the initial page_view.
 */
export function grantAnalyticsConsent(measurementId: string): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const id = getGaMeasurementId(measurementId);
  if (!id) return;

  const gtag = ensureGtag();

  if (!started) {
    gtag("consent", "default", DENIED_CONSENT);
    gtag("js", new Date());
    started = true;
  }

  gtag("consent", "update", {analytics_storage: "granted"});

  if (!configured) {
    // No manual page_view: GA4 enhanced measurement follows App Router
    // history changes on its own.
    gtag("config", id);
    configured = true;
  }

  loadGtagScript(id);
}

/**
 * Withdraws analytics consent and expires the GA cookies, both for the
 * current host and for its cookie domain without "www".
 */
export function revokeAnalyticsConsent(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  if (window.gtag) {
    window.gtag("consent", "update", DENIED_CONSENT);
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
