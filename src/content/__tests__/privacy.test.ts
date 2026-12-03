import {describe, expect, it} from "vitest";
import {baseContent} from "..";
import {listEditableFields} from "../overrides";

describe("privacy notice content", () => {
  it("has the provisional notice in both languages", () => {
    for (const locale of ["en", "es"] as const) {
      const notice = baseContent[locale].privacyNotice;
      expect(notice.hero.title.length).toBeGreaterThan(0);
      expect(notice.draft.label.length).toBeGreaterThan(0);
      expect(notice.draft.text).toMatch(/AI|inteligencia artificial/i);
      expect(notice.sections.length).toBeGreaterThan(0);
      for (const section of notice.sections) {
        expect(section.heading.length).toBeGreaterThan(0);
        expect(section.paragraphs.length).toBeGreaterThan(0);
      }
      expect(notice.contact.heading.length).toBeGreaterThan(0);
    }
  });

  it("is editable from the admin panel", () => {
    const paths = listEditableFields(baseContent.es).map((field) => field.path);
    expect(paths).toContain("privacyNotice.hero.title");
    expect(paths).toContain("privacyNotice.draft.text");
    expect(paths).toContain("privacyNotice.sections.0.heading");
    expect(paths).toContain("privacyNotice.sections.0.paragraphs.0");
    expect(paths).toContain("privacyNotice.contact.text");
  });
});
