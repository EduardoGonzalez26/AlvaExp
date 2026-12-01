import {describe, expect, it} from "vitest";
import {applyOverrides, listEditableFields} from "../overrides";

const base = {
  hero: {title: "Hola", paragraphs: ["Uno", "Dos"], cta: {label: "Ir", href: "/about"}},
  sourceIds: ["D1"]
};

describe("content overrides", () => {
  it("lists visible strings and skips routes and ids", () => {
    expect(listEditableFields(base).map((f) => f.path)).toEqual([
      "hero.title",
      "hero.paragraphs.0",
      "hero.paragraphs.1",
      "hero.cta.label"
    ]);
  });

  it("replaces strings without touching the base object", () => {
    const result = applyOverrides(base, {"hero.title": "Hi", "hero.paragraphs.1": "Two"});
    expect(result.hero.title).toBe("Hi");
    expect(result.hero.paragraphs).toEqual(["Uno", "Two"]);
    expect(base.hero.title).toBe("Hola");
  });

  it("ignores unknown paths, non-string targets and protected keys", () => {
    const result = applyOverrides(base, {"nope.x": "a", hero: "b", "hero.cta.href": "/evil"});
    expect(result).toEqual(base);
  });
});
