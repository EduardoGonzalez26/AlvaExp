import {describe, expect, it} from "vitest";
import {
  DEFAULT_COUNTRY_CODE,
  getCountryOptions,
  isIsoCountryCode,
  ISO_COUNTRY_CODES
} from "../countries";

describe("country options", () => {
  it("contains every ISO 3166-1 alpha-2 code once", () => {
    expect(ISO_COUNTRY_CODES).toHaveLength(249);
    expect(new Set(ISO_COUNTRY_CODES).size).toBe(249);

    for (const code of ISO_COUNTRY_CODES) {
      expect(code).toMatch(/^[A-Z]{2}$/);
    }
  });

  it("validates codes against the shared ISO list", () => {
    expect(isIsoCountryCode("US")).toBe(true);
    expect(isIsoCountryCode("ZZ")).toBe(false);
    expect(isIsoCountryCode("UK")).toBe(false);
    expect(isIsoCountryCode("us")).toBe(false);
  });

  it("preselects the United States", () => {
    expect(DEFAULT_COUNTRY_CODE).toBe("US");
    expect(isIsoCountryCode(DEFAULT_COUNTRY_CODE)).toBe(true);
  });

  it("localizes names and uses the code as the submitted value", () => {
    const english = getCountryOptions("en");
    const spanish = getCountryOptions("es");

    expect(english.find((option) => option.value === "US")?.label).toBe(
      "United States"
    );
    expect(spanish.find((option) => option.value === "US")?.label).toBe(
      "Estados Unidos"
    );
    expect(spanish.find((option) => option.value === "MX")?.label).toBe(
      "México"
    );
  });

  it("puts the default country first and sorts the rest by localized label", () => {
    for (const locale of ["en", "es"] as const) {
      const options = getCountryOptions(locale);

      expect(options[0]?.value).toBe(DEFAULT_COUNTRY_CODE);
      expect(options).toHaveLength(ISO_COUNTRY_CODES.length);

      const rest = options.slice(1).map((option) => option.label);
      const sorted = [...rest].sort(new Intl.Collator(locale).compare);

      expect(rest).toEqual(sorted);
    }
  });
});
