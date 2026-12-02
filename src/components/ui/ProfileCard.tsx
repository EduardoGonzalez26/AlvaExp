import Image from "next/image";
import {useTranslations} from "next-intl";
import type {TeamMember} from "@/content/team";
import type {Locale} from "@/content/types";
import {LocalizedText} from "./LocalizedText";

export type TeamVariant = "summary" | "bio";

type Props = {
  member: TeamMember;
  /** Home uses the short summary; About uses the full bio. */
  variant: TeamVariant;
  locale: Locale;
  /** `sizes` for the photo; the layout that places the card knows its width. */
  sizes?: string;
};

/**
 * Team card: optional photo, name, role and optional contact details, plus the
 * approved copy. Photos are edited from the admin panel. Role, location, email
 * and phone are optional; empty values render nothing (no gaps). By editorial
 * rule there is still no link, button or icon to a personal or social profile:
 * the only links are mailto: and tel:.
 *
 * Visual: a blue card with the sage tab peeking behind it, as in the decks.
 * On hover it behaves like a folder: the tab rises and turns green, the card
 * lifts and its top-right corner folds over (see .folder).
 */
export function ProfileCard({
  member,
  variant,
  locale,
  sizes = "(min-width:768px) 50vw, 100vw"
}: Props) {
  const t = useTranslations("Ui");
  const name = member.name[locale];
  const role = member.role[locale].trim();
  const location = member.location[locale].trim();
  const email = member.email.trim();
  const phone = member.phone.trim();
  const hasContact = Boolean(location || email || phone);
  const source = variant === "bio" ? member.bio[locale] : [member.summary[locale]];
  const paragraphs = source.map((paragraph) => paragraph.trim()).filter(Boolean);

  return (
    <div className="group relative h-full pt-3">
      <div
        aria-hidden="true"
        className="absolute inset-x-4 top-0 h-8 rounded-t-xl bg-alva-sage transition-[translate,background-color] duration-[420ms] ease-(--ease-brand) group-hover:-translate-y-1.5 group-hover:bg-alva-green md:right-1/3"
      />
      <article
        data-surface="dark"
        className="folder flex h-full flex-col p-[clamp(1.75rem,3.5vw,3rem)] text-alva-paper"
      >
        <span aria-hidden="true" className="folder-surface bg-alva-blue" />
        <span aria-hidden="true" className="folder-flap bg-alva-sage" />
        {member.photo ? (
          <div className="relative mb-6 aspect-[4/3] overflow-hidden rounded-lg bg-alva-navy/40">
            <Image
              alt={name}
              className="object-cover"
              fill
              sizes={sizes}
              src={member.photo}
            />
          </div>
        ) : null}
        <h3 className="text-profile-name">{name}</h3>
        {role ? (
          <p className="mt-3 font-mono text-eyebrow uppercase text-alva-sage">{role}</p>
        ) : null}
        <div
          aria-hidden="true"
          className="mt-5 h-px w-16 bg-alva-stone transition-[width] duration-(--duration-fill) ease-(--ease-brand) group-hover:w-full"
        />
        {hasContact ? (
          <ul aria-label={t("teamContact")} className="mt-5 grid gap-2 text-ui-sm">
            {location ? (
              <li className="flex min-w-0 items-start gap-2">
                <Icon name="pin" />
                <span className="min-w-0 break-words">
                  <span className="sr-only">{t("teamLocation")}: </span>
                  {location}
                </span>
              </li>
            ) : null}
            {email ? (
              <li className="flex min-w-0 items-start gap-2">
                <Icon name="mail" />
                <a
                  className="-my-1.5 min-w-0 rounded-sm py-1.5 break-words underline-offset-4 hover:underline focus-visible:underline"
                  href={`mailto:${email}`}
                >
                  <span className="sr-only">{t("teamEmail")}: </span>
                  {email}
                </a>
              </li>
            ) : null}
            {phone ? (
              <li className="flex min-w-0 items-start gap-2">
                <Icon name="phone" />
                <a
                  className="-my-1.5 min-w-0 rounded-sm py-1.5 break-words underline-offset-4 hover:underline focus-visible:underline"
                  href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                >
                  <span className="sr-only">{t("teamPhone")}: </span>
                  {phone}
                </a>
              </li>
            ) : null}
          </ul>
        ) : null}
        <div className="mt-6 grid gap-5">
          {paragraphs.map((paragraph, index) => (
            <p className="text-body text-pretty" key={`${index}-${paragraph.slice(0, 40)}`}>
              <LocalizedText locale={locale} text={paragraph} />
            </p>
          ))}
        </div>
      </article>
    </div>
  );
}

/** 16px line icons for the contact list; decorative, inherits the text color. */
function Icon({name}: {name: "pin" | "mail" | "phone"}) {
  const paths = {
    pin: (
      <>
        <path d="M12 21s-6-5.1-6-10a6 6 0 1 1 12 0c0 4.9-6 10-6 10z" />
        <circle cx="12" cy="11" r="2.25" />
      </>
    ),
    mail: (
      <>
        <rect height="14" rx="1.5" width="18" x="3" y="5" />
        <path d="m3.5 6.5 8.5 6 8.5-6" />
      </>
    ),
    phone: (
      <path d="M6.228 3.75h2.386l1.492 3.73-1.865 1.12a12.03 12.03 0 0 0 5.16 5.16l1.12-1.865 3.729 1.492v2.386a2.227 2.227 0 0 1-2.423 2.222A17.5 17.5 0 0 1 4.006 6.173 2.227 2.227 0 0 1 6.228 3.75z" />
    )
  };
  return (
    <svg
      aria-hidden="true"
      className="mt-0.5 size-4 shrink-0 text-alva-sage"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
    >
      {paths[name]}
    </svg>
  );
}
