import {afterEach, describe, expect, it} from "vitest";
import {
  createGtag,
  getGaMeasurementId,
  getGtmId,
  isAnalyticsEnabled
} from "../analytics";
import {
  CONSENT_STORAGE_KEY,
  isAnalyticsCookieName,
  parseConsent,
  readConsent,
  writeConsent
} from "../consent";

const originalSiteIndexable = process.env.SITE_INDEXABLE;
const originalMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
const originalGtmId = process.env.NEXT_PUBLIC_GTM_ID;

afterEach(() => {
  if (originalSiteIndexable === undefined) {
    delete process.env.SITE_INDEXABLE;
  } else {
    process.env.SITE_INDEXABLE = originalSiteIndexable;
  }

  if (originalMeasurementId === undefined) {
    delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
  } else {
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = originalMeasurementId;
  }

  if (originalGtmId === undefined) {
    delete process.env.NEXT_PUBLIC_GTM_ID;
  } else {
    process.env.NEXT_PUBLIC_GTM_ID = originalGtmId;
  }
});

describe("getGaMeasurementId", () => {
  it("returns null when the value is absent or blank", () => {
    delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

    expect(getGaMeasurementId()).toBeNull();
    expect(getGaMeasurementId(undefined)).toBeNull();
    expect(getGaMeasurementId(null)).toBeNull();
    expect(getGaMeasurementId("")).toBeNull();
    expect(getGaMeasurementId("   ")).toBeNull();
  });

  it("rejects values that are not GA4 measurement IDs", () => {
    for (const value of ["UA-12345-1", "G-", "GT-ABC123", "g-abc123", "G-ABC 123"]) {
      expect(getGaMeasurementId(value)).toBeNull();
    }
  });

  it("accepts a valid ID and trims surrounding whitespace", () => {
    expect(getGaMeasurementId("G-ABC123")).toBe("G-ABC123");
    expect(getGaMeasurementId("  G-ABC123  ")).toBe("G-ABC123");
  });

  it("reads the environment variable by default", () => {
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = " G-ENV123 ";

    expect(getGaMeasurementId()).toBe("G-ENV123");
  });
});

describe("getGtmId", () => {
  it("returns null when the value is absent or blank", () => {
    delete process.env.NEXT_PUBLIC_GTM_ID;

    expect(getGtmId()).toBeNull();
    expect(getGtmId(undefined)).toBeNull();
    expect(getGtmId(null)).toBeNull();
    expect(getGtmId("")).toBeNull();
    expect(getGtmId("   ")).toBeNull();
  });

  it("rejects values that are not GTM container IDs", () => {
    for (const value of [
      "GTM-",
      "GTM-abc123",
      "G-ABC123",
      "UA-12345-1",
      "GTM-ABC 123",
      "gtm-ABC123"
    ]) {
      expect(getGtmId(value)).toBeNull();
    }
  });

  it("accepts a valid ID and trims surrounding whitespace", () => {
    expect(getGtmId("GTM-5QZ6NBM8")).toBe("GTM-5QZ6NBM8");
    expect(getGtmId("  GTM-ABC123  ")).toBe("GTM-ABC123");
  });

  it("reads the environment variable by default", () => {
    process.env.NEXT_PUBLIC_GTM_ID = " GTM-ENV123 ";

    expect(getGtmId()).toBe("GTM-ENV123");
  });
});

describe("createGtag", () => {
  type QueuedCommand = {length: number; [index: number]: unknown};

  it("queues the array-like arguments object, not a real array", () => {
    const dataLayer: unknown[] = [];
    const gtag = createGtag(dataLayer);

    gtag("config", "G-TEST");

    expect(dataLayer).toHaveLength(1);
    const command = dataLayer[0] as QueuedCommand;
    expect(Array.isArray(command)).toBe(false);
    expect(command.length).toBe(2);
    expect(command[0]).toBe("config");
    expect(command[1]).toBe("G-TEST");
  });

  it("preserves every argument, including objects", () => {
    const dataLayer: unknown[] = [];
    const gtag = createGtag(dataLayer);
    const params = {test_param: "alva"};

    gtag("event", "test_alva", params);

    const command = dataLayer[0] as QueuedCommand;
    expect(command.length).toBe(3);
    expect(command[0]).toBe("event");
    expect(command[1]).toBe("test_alva");
    expect(command[2]).toBe(params);
  });
});

describe("isAnalyticsEnabled", () => {
  it("requires the indexing gate even with valid IDs", () => {
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-ABC123";
    process.env.NEXT_PUBLIC_GTM_ID = "GTM-ABC123";
    process.env.SITE_INDEXABLE = "false";
    expect(isAnalyticsEnabled()).toBe(false);

    delete process.env.SITE_INDEXABLE;
    expect(isAnalyticsEnabled()).toBe(false);
  });

  it("enables analytics with a valid GA4 ID only", () => {
    process.env.SITE_INDEXABLE = "true";
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-ABC123";
    delete process.env.NEXT_PUBLIC_GTM_ID;

    expect(isAnalyticsEnabled()).toBe(true);
  });

  it("enables analytics with a valid GTM ID only", () => {
    process.env.SITE_INDEXABLE = "true";
    delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    process.env.NEXT_PUBLIC_GTM_ID = "GTM-ABC123";

    expect(isAnalyticsEnabled()).toBe(true);
  });

  it("enables analytics with both valid IDs", () => {
    process.env.SITE_INDEXABLE = "true";
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-ABC123";
    process.env.NEXT_PUBLIC_GTM_ID = "GTM-ABC123";

    expect(isAnalyticsEnabled()).toBe(true);
  });

  it("stays disabled without valid IDs even when the gate is open", () => {
    process.env.SITE_INDEXABLE = "true";

    delete process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;
    delete process.env.NEXT_PUBLIC_GTM_ID;
    expect(isAnalyticsEnabled()).toBe(false);

    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "UA-12345-1";
    process.env.NEXT_PUBLIC_GTM_ID = "GTM-";
    expect(isAnalyticsEnabled()).toBe(false);

    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID = "G-";
    delete process.env.NEXT_PUBLIC_GTM_ID;
    expect(isAnalyticsEnabled()).toBe(false);
  });
});

describe("parseConsent", () => {
  it("accepts only the two stored decisions", () => {
    expect(parseConsent("granted")).toBe("granted");
    expect(parseConsent("denied")).toBe("denied");
  });

  it("treats absent or unknown values as no decision", () => {
    for (const value of [null, undefined, "", "GRANTED", "true", "denied "]) {
      expect(parseConsent(value)).toBeNull();
    }
  });
});

function createStorage() {
  const values = new Map<string, string>();

  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    }
  };
}

describe("readConsent and writeConsent", () => {
  it("writes and reads the decision under the versioned key", () => {
    const storage = createStorage();

    writeConsent(storage, "granted");
    expect(storage.values.get(CONSENT_STORAGE_KEY)).toBe("granted");
    expect(readConsent(storage)).toBe("granted");

    writeConsent(storage, "denied");
    expect(readConsent(storage)).toBe("denied");
  });

  it("treats absent or invalid stored values as no decision", () => {
    const storage = createStorage();

    expect(readConsent(storage)).toBeNull();

    storage.values.set(CONSENT_STORAGE_KEY, "yes");
    expect(readConsent(storage)).toBeNull();

    expect(readConsent(null)).toBeNull();
    expect(readConsent(undefined)).toBeNull();
  });

  it("survives storage that is unavailable", () => {
    const blocked = {
      getItem(): string | null {
        throw new Error("blocked");
      },
      setItem(): void {
        throw new Error("blocked");
      }
    };

    expect(readConsent(blocked)).toBeNull();
    expect(() => writeConsent(blocked, "denied")).not.toThrow();
  });
});

describe("isAnalyticsCookieName", () => {
  it("matches GA4 cookies", () => {
    for (const name of ["_ga", "_ga_ABC123", "_ga_ABC123_XYZ"]) {
      expect(isAnalyticsCookieName(name)).toBe(true);
    }
  });

  it("does not match unrelated cookies", () => {
    for (const name of ["NEXT_LOCALE", "ga", "_gcl_au", "__ga"]) {
      expect(isAnalyticsCookieName(name)).toBe(false);
    }
  });
});
