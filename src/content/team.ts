import {z} from "zod";
import type {Locale} from "./types";
import teamData from "./team.json";

/**
 * Team and footer contact content. The JSON file is the single source so the
 * admin panel can add, edit, reorder and remove members without touching code.
 *
 * Keep this module free of Node imports: server components and unit tests both
 * import it at runtime.
 */

/** Same pattern the admin image API accepts for team photo file names. */
const TEAM_MEMBER_ID_PATTERN = /^[a-z0-9][a-z0-9-]{1,39}$/;
const TEAM_PHONE_PATTERN = /^[+0-9()\-.\s]{3,40}$/;

const localizedNameSchema = z.object({
  es: z.string().min(1).max(120),
  en: z.string().min(1).max(120)
});

const localizedTextSchema = z.object({
  es: z.string().max(2000),
  en: z.string().max(2000)
});

const localizedParagraphsSchema = z.object({
  es: z.array(z.string().max(5000)).max(12),
  en: z.array(z.string().max(5000)).max(12)
});

const localizedRoleSchema = z.object({
  es: z.string().max(120),
  en: z.string().max(120)
});

const localizedLocationSchema = z.object({
  es: z.string().max(200),
  en: z.string().max(200)
});

const emailSchema = z
  .string()
  .trim()
  .max(254)
  .refine((value) => value === "" || z.email().safeParse(value).success, {
    message: "Invalid email address."
  });

const phoneSchema = z
  .string()
  .trim()
  .refine((value) => value === "" || TEAM_PHONE_PATTERN.test(value), {
    message: "Invalid phone number."
  });

/**
 * A member photo is either absent or the public URL derived from its own id.
 * This keeps the admin upload, the JSON file and the rendered <Image> in sync
 * and prevents saving a path that could overwrite another member's file.
 */
const teamMemberSchema = z
  .object({
    id: z.string().regex(TEAM_MEMBER_ID_PATTERN, "Invalid member id."),
    name: localizedNameSchema,
    visible: z.boolean(),
    photo: z.string().nullable(),
    summary: localizedTextSchema,
    bio: localizedParagraphsSchema,
    role: localizedRoleSchema,
    location: localizedLocationSchema,
    email: emailSchema,
    phone: phoneSchema
  })
  .superRefine((member, ctx) => {
    const expected = `/images/team/${member.id}.jpg`;
    if (member.photo !== null && member.photo !== expected) {
      ctx.addIssue({
        code: "custom",
        message: `Photo must be ${expected}.`,
        path: ["photo"]
      });
    }
  });

const teamContactSchema = z.object({
  email: emailSchema,
  phone: phoneSchema,
  address: z.object({
    es: z.string().trim().max(300),
    en: z.string().trim().max(300)
  })
});

export const teamContentSchema = z
  .object({
    members: z.array(teamMemberSchema).max(20),
    contact: teamContactSchema
  })
  .superRefine((content, ctx) => {
    const seen = new Set<string>();
    content.members.forEach((member, index) => {
      if (seen.has(member.id)) {
        ctx.addIssue({
          code: "custom",
          message: `Duplicate member id "${member.id}".`,
          path: ["members", index, "id"]
        });
      }
      seen.add(member.id);
    });
  });

export type TeamMember = z.infer<typeof teamMemberSchema>;
export type TeamContact = z.infer<typeof teamContactSchema>;
export type TeamContent = z.infer<typeof teamContentSchema>;

/** Strict parser shared by the module load and the admin API. */
export function parseTeamContent(input: unknown): TeamContent {
  return teamContentSchema.parse(input);
}

// Fail loudly during build if team.json drifts from the schema above.
export const teamContent: TeamContent = parseTeamContent(teamData);

export function getVisibleTeamMembers(): TeamMember[] {
  return teamContent.members.filter((member) => member.visible);
}

/**
 * Footer contact for one locale. Empty values stay empty so the footer can
 * omit them; surrounding whitespace never reaches the rendered output.
 */
export function getTeamContact(locale: Locale): {
  email: string;
  phone: string;
  address: string;
} {
  return {
    email: teamContent.contact.email.trim(),
    phone: teamContent.contact.phone.trim(),
    address: teamContent.contact.address[locale].trim()
  };
}
