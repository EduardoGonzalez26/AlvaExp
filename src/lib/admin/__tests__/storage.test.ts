import {afterEach, describe, expect, it, vi} from "vitest";
import {storageMode} from "../storage";

const ENV_KEYS = ["NODE_ENV", "ADMIN_STORAGE", "GITHUB_TOKEN", "GITHUB_REPO"] as const;
type EnvKey = (typeof ENV_KEYS)[number];

/**
 * Sets every relevant variable explicitly; keys left out are stubbed as
 * undefined so values from the shell cannot leak into the case.
 */
function setEnv(values: Partial<Record<EnvKey, string>>) {
  for (const key of ENV_KEYS) vi.stubEnv(key, values[key]);
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("storageMode", () => {
  it("development with GitHub credentials stores locally by default", () => {
    setEnv({
      NODE_ENV: "development",
      GITHUB_TOKEN: "token",
      GITHUB_REPO: "owner/repo"
    });
    expect(storageMode()).toBe("local");
  });

  it("development without GitHub credentials stores locally", () => {
    setEnv({NODE_ENV: "development"});
    expect(storageMode()).toBe("local");
  });

  it("development with ADMIN_STORAGE=github and credentials uses GitHub", () => {
    setEnv({
      NODE_ENV: "development",
      ADMIN_STORAGE: "github",
      GITHUB_TOKEN: "token",
      GITHUB_REPO: "owner/repo"
    });
    expect(storageMode()).toBe("github");
  });

  it("development with ADMIN_STORAGE=github and no credentials is unavailable", () => {
    setEnv({NODE_ENV: "development", ADMIN_STORAGE: "github"});
    expect(storageMode()).toBe("unavailable");
  });

  it("development with ADMIN_STORAGE=local stores locally", () => {
    setEnv({NODE_ENV: "development", ADMIN_STORAGE: "local"});
    expect(storageMode()).toBe("local");
  });

  it("test environment stores locally by default", () => {
    setEnv({
      NODE_ENV: "test",
      GITHUB_TOKEN: "token",
      GITHUB_REPO: "owner/repo"
    });
    expect(storageMode()).toBe("local");
  });

  it("production with credentials uses GitHub", () => {
    setEnv({
      NODE_ENV: "production",
      GITHUB_TOKEN: "token",
      GITHUB_REPO: "owner/repo"
    });
    expect(storageMode()).toBe("github");
  });

  it("production without credentials is unavailable", () => {
    setEnv({NODE_ENV: "production"});
    expect(storageMode()).toBe("unavailable");
  });

  it("production with ADMIN_STORAGE=local is unavailable", () => {
    setEnv({
      NODE_ENV: "production",
      ADMIN_STORAGE: "local",
      GITHUB_TOKEN: "token",
      GITHUB_REPO: "owner/repo"
    });
    expect(storageMode()).toBe("unavailable");
  });

  it("production with ADMIN_STORAGE=github and credentials uses GitHub", () => {
    setEnv({
      NODE_ENV: "production",
      ADMIN_STORAGE: "github",
      GITHUB_TOKEN: "token",
      GITHUB_REPO: "owner/repo"
    });
    expect(storageMode()).toBe("github");
  });

  it("trims and lowercases ADMIN_STORAGE", () => {
    setEnv({
      NODE_ENV: "development",
      ADMIN_STORAGE: "  GitHub  ",
      GITHUB_TOKEN: "token",
      GITHUB_REPO: "owner/repo"
    });
    expect(storageMode()).toBe("github");
  });

  it("ignores an invalid ADMIN_STORAGE value and applies the default", () => {
    setEnv({
      NODE_ENV: "development",
      ADMIN_STORAGE: "cloud",
      GITHUB_TOKEN: "token",
      GITHUB_REPO: "owner/repo"
    });
    expect(storageMode()).toBe("local");

    setEnv({
      NODE_ENV: "production",
      ADMIN_STORAGE: "cloud",
      GITHUB_TOKEN: "token",
      GITHUB_REPO: "owner/repo"
    });
    expect(storageMode()).toBe("github");
  });
});
