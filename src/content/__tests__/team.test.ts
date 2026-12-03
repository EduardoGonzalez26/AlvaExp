import {afterEach, describe, expect, it, vi} from "vitest";
import teamData from "../team.json";
import {
  getTeamContact,
  getVisibleTeamMembers,
  parseTeamContent,
  teamContent
} from "../team";

function member(overrides: Record<string, unknown> = {}) {
  return {
    id: "emilio",
    name: {es: "Emilio Rivas", en: "Emilio Rivas Garin"},
    visible: true,
    photo: null,
    summary: {es: "Resumen", en: "Summary"},
    bio: {es: ["Uno"], en: ["One"]},
    role: {es: "", en: ""},
    location: {es: "", en: ""},
    email: "",
    phone: "",
    ...overrides
  };
}

function contact(overrides: Record<string, unknown> = {}) {
  return {
    email: "",
    phone: "",
    address: {es: "", en: ""},
    ...overrides
  };
}

function content(overrides: Record<string, unknown> = {}): unknown {
  return {
    members: [member()],
    contact: contact(),
    ...overrides
  };
}

afterEach(() => {
  vi.doUnmock("../team.json");
  vi.resetModules();
});

describe("team content", () => {
  it("parses the current team.json", () => {
    expect(() => parseTeamContent(teamData)).not.toThrow();
    expect(teamContent.members).toHaveLength(teamData.members.length);
  });

  it("has unique member ids", () => {
    const ids = teamContent.members.map((entry) => entry.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("returns exactly the members marked visible in team.json", () => {
    const visible = getVisibleTeamMembers();
    const expected = teamContent.members.filter((entry) => entry.visible);

    expect(visible.map((entry) => entry.id)).toEqual(expected.map((entry) => entry.id));
    expect(visible.every((entry) => entry.visible)).toBe(true);
  });

  it("excludes hidden members by default", async () => {
    vi.resetModules();
    vi.doMock("../team.json", () => ({
      default: {
        members: [
          member({id: "visible-member", visible: true}),
          member({
            id: "hidden-member",
            visible: false,
            name: {es: "Oculto", en: "Hidden"}
          })
        ],
        contact: contact()
      }
    }));

    const {getVisibleTeamMembers: getMockedVisibleMembers} = await import("../team");

    expect(getMockedVisibleMembers().map((entry) => entry.id)).toEqual([
      "visible-member"
    ]);
  });

  it("returns contact values and keeps empty ones as empty", () => {
    expect(getTeamContact("es")).toEqual({
      email: "alvaexpansion@gmail.com",
      phone: "+525536447818",
      address: ""
    });
    expect(getTeamContact("en")).toEqual({
      email: "alvaexpansion@gmail.com",
      phone: "+525536447818",
      address: ""
    });
  });

  it("trims contact values", async () => {
    vi.resetModules();
    vi.doMock("../team.json", () => ({
      default: {
        members: [],
        contact: {
          email: "  ops@example.com  ",
          phone: "  +1 (555) 010-0200  ",
          address: {es: "  Ciudad de México  ", en: "  Mexico City  "}
        }
      }
    }));

    const {getTeamContact: getTrimmedContact} = await import("../team");

    expect(getTrimmedContact("es")).toEqual({
      email: "ops@example.com",
      phone: "+1 (555) 010-0200",
      address: "Ciudad de México"
    });
    expect(getTrimmedContact("en")).toEqual({
      email: "ops@example.com",
      phone: "+1 (555) 010-0200",
      address: "Mexico City"
    });
  });

  it.each(["a", "-emilio", "Emilio", "emilio_rivas", "emilio!"])(
    "rejects invalid member id %s",
    (id) => {
      expect(() =>
        parseTeamContent(content({members: [member({id})]}))
      ).toThrow();
    }
  );

  it("rejects duplicate member ids", () => {
    expect(() =>
      parseTeamContent(
        content({
          members: [member({id: "emilio"}), member({id: "emilio"})]
        })
      )
    ).toThrow(/Duplicate member id/);
  });

  it("rejects a photo that does not match the member id", () => {
    expect(() =>
      parseTeamContent(
        content({members: [member({photo: "/images/team/edgar.jpg"})]})
      )
    ).toThrow(/Photo must be/);

    expect(() =>
      parseTeamContent(
        content({members: [member({photo: "/images/team/emilio.jpg"})]})
      )
    ).not.toThrow();
  });

  it("accepts empty member email and phone", () => {
    expect(() => parseTeamContent(content())).not.toThrow();
  });

  it("accepts valid member email and phone", () => {
    expect(() =>
      parseTeamContent(
        content({
          members: [
            member({email: "member@example.com", phone: "+1 (555) 010-0200"})
          ]
        })
      )
    ).not.toThrow();
  });

  it("rejects invalid member email", () => {
    expect(() =>
      parseTeamContent(content({members: [member({email: "not-an-email"})]}))
    ).toThrow();
    expect(() =>
      parseTeamContent(
        content({members: [member({email: `${"a".repeat(255)}@example.com`})]})
      )
    ).toThrow();
  });

  it("rejects invalid member phone", () => {
    expect(() =>
      parseTeamContent(content({members: [member({phone: "call me"})]}))
    ).toThrow(/Invalid phone number/);
  });

  it("enforces role and location limits", () => {
    expect(() =>
      parseTeamContent(
        content({
          members: [
            member({
              role: {es: "a".repeat(120), en: "b".repeat(120)},
              location: {es: "c".repeat(200), en: "d".repeat(200)}
            })
          ]
        })
      )
    ).not.toThrow();
    expect(() =>
      parseTeamContent(
        content({members: [member({role: {es: "a".repeat(121), en: ""}})]})
      )
    ).toThrow();
    expect(() =>
      parseTeamContent(
        content({members: [member({location: {es: "", en: "d".repeat(201)}})]})
      )
    ).toThrow();
  });

  it("rejects invalid contact values", () => {
    expect(() =>
      parseTeamContent(content({contact: contact({email: "not-an-email"})}))
    ).toThrow();
    expect(() =>
      parseTeamContent(content({contact: contact({email: `${"a".repeat(255)}@example.com`})}))
    ).toThrow();
    expect(() =>
      parseTeamContent(content({contact: contact({phone: "call me"})}))
    ).toThrow();
  });

  it("allows at most 20 members", () => {
    const members = Array.from({length: 21}, (_, index) =>
      member({id: `member-${index}`})
    );

    expect(() => parseTeamContent(content({members}))).toThrow();
    expect(() =>
      parseTeamContent(content({members: members.slice(0, 20)}))
    ).not.toThrow();
  });
});
