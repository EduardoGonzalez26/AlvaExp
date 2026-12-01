import {afterEach, beforeEach, describe, expect, it} from "vitest";
import {getPathname} from "@/i18n/navigation";
import {toInternalPathname, type AppPathname} from "@/lib/locale";

describe("toInternalPathname", () => {
  it("keeps internal keys and the root", () => {
    expect(toInternalPathname("/")).toBe("/");
    expect(toInternalPathname("/cookie-policy")).toBe("/cookie-policy");
  });

  it("drops the trailing slash returned while statically rendering /es", () => {
    expect(toInternalPathname("/cookie-policy/")).toBe("/cookie-policy");
    expect(toInternalPathname("/privacy-notice/")).toBe("/privacy-notice");
    expect(toInternalPathname("/how-we-work/")).toBe("/how-we-work");
  });

  it("maps localized slugs back to the internal key", () => {
    expect(toInternalPathname("/politica-de-cookies/")).toBe("/cookie-policy");
    expect(toInternalPathname("/aviso-de-privacidad")).toBe("/privacy-notice");
    expect(toInternalPathname("/conversemos/")).toBe("/start-a-conversation");
  });

  it("is safe for unknown paths and missing values", () => {
    expect(toInternalPathname("/does-not-exist/")).toBe("/does-not-exist");
    expect(toInternalPathname(null)).toBe("/");
    expect(toInternalPathname("")).toBe("/");
  });
});

describe("getPathname with trailingSlash (as built by the next-intl plugin)", () => {
  let previous: string | undefined;

  beforeEach(() => {
    previous = process.env._next_intl_trailing_slash;
    process.env._next_intl_trailing_slash = "true";
  });

  afterEach(() => {
    if (previous === undefined) delete process.env._next_intl_trailing_slash;
    else process.env._next_intl_trailing_slash = previous;
  });

  const expected: Record<AppPathname, {en: string; es: string}> = {
    // next-intl leaves the locale root bare; next/link renders it as "/es/".
    "/": {en: "/", es: "/es"},
    "/how-we-work": {en: "/how-we-work/", es: "/es/como-trabajamos/"},
    "/why-latin-america": {en: "/why-latin-america/", es: "/es/por-que-america-latina/"},
    "/about": {en: "/about/", es: "/es/nosotros/"},
    "/start-a-conversation": {en: "/start-a-conversation/", es: "/es/conversemos/"},
    "/privacy-notice": {en: "/privacy-notice/", es: "/es/aviso-de-privacidad/"},
    "/cookie-policy": {en: "/cookie-policy/", es: "/es/politica-de-cookies/"}
  };

  for (const [href, urls] of Object.entries(expected) as [AppPathname, {en: string; es: string}][]) {
    it(`${href} -> ${urls.en} | ${urls.es}`, () => {
      expect(getPathname({href, locale: "en"})).toBe(urls.en);
      expect(getPathname({href, locale: "es"})).toBe(urls.es);
      // The switcher normalizes first; the static-render pathname must
      // resolve to the same final URL.
      expect(getPathname({href: toInternalPathname(`${href}/`), locale: "es"})).toBe(urls.es);
    });
  }
});
