import {describe, expect, it} from "vitest";
import {isTeamPhotoPath} from "../admin/images";

describe("team photo paths", () => {
  it("accepts public/images/team/<id>.jpg", () => {
    expect(isTeamPhotoPath("public/images/team/emilio.jpg")).toBe(true);
    expect(isTeamPhotoPath("public/images/team/edgar-2.jpg")).toBe(true);
  });

  it("rejects other folders, formats, ids and traversal", () => {
    for (const path of [
      "public/images/team/Emilio.jpg",
      "public/images/team/emilio.png",
      "public/images/team/emilio.jpg/extra",
      "public/images/team/../team/emilio.jpg",
      "public/images/teams/emilio.jpg",
      "src/content/team.json"
    ]) {
      expect(isTeamPhotoPath(path)).toBe(false);
    }
  });
});
