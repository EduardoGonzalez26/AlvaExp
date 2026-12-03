import {defineRouting} from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "es"],
  defaultLocale: "en",
  // English lives at "/", Spanish at "/es".
  localePrefix: "as-needed",
  // No automatic detection: "/" is always English, whatever the browser
  // language or a previous visit. Spanish only via the switcher or "/es".
  localeDetection: false,
  // The language lives in the URL, so no preference cookie (NEXT_LOCALE) is
  // written. Keep the Cookie Policy in sync if this changes.
  localeCookie: false,
  // hreflang is emitted once, through the Metadata API, so that every URL is
  // built from NEXT_PUBLIC_SITE_URL. The middleware's request-origin Link
  // header would be a second, possibly different, source of truth.
  alternateLinks: false,
  pathnames: {
    "/": "/",
    "/how-we-work": {
      en: "/how-we-work",
      es: "/como-trabajamos"
    },
    "/why-latin-america": {
      en: "/why-latin-america",
      es: "/por-que-america-latina"
    },
    "/about": {
      en: "/about",
      es: "/nosotros"
    },
    "/start-a-conversation": {
      en: "/start-a-conversation",
      es: "/conversemos"
    },
    "/privacy-notice": {
      en: "/privacy-notice",
      es: "/aviso-de-privacidad"
    },
    "/cookie-policy": {
      en: "/cookie-policy",
      es: "/politica-de-cookies"
    }
  }
});
