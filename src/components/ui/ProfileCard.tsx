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
};

/** Up to two initials, shown in the round avatar when there is no photo. */
function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

/**
 * Team card: round photo (or initials), name, role and optional contact
 * details in a header row, then the approved copy at full width. Photos are
 * edited from the admin panel. Role, location, email, phone and bio are
 * optional; empty values render nothing, so a member with no bio gets a
 * compact card. By editorial rule there is no link to a personal or social
 * profile: the only links are mailto: and tel:.
 *
 * Visual: a blue card with the sage tab peeking behind it, as in the decks.
 * On hover it behaves like a folder: the tab rises and turns green, the card
 * lifts and its top-right corner folds over (see .folder).
 */
export function ProfileCard({member, variant, locale}: Props) {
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
        className="folder flex h-full flex-col p-[clamp(1.5rem,3vw,2.75rem)] text-alva-paper"
      >
        <span aria-hidden="true" className="folder-surface bg-alva-blue" />
        <span aria-hidden="true" className="folder-flap bg-alva-sage" />

        <div className="flex items-center gap-[clamp(1.25rem,3vw,2.5rem)]">
          {/* Decorative: the name sits right beside it. */}
          <div
            aria-hidden="true"
            className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-full bg-alva-navy/40 font-serif text-card-title text-alva-sage ring-2 ring-alva-sage ring-offset-4 ring-offset-alva-blue md:size-28 lg:size-36"
          >
            {member.photo ? (
              <Image
                alt=""
                className="object-cover"
                fill
                sizes="(min-width:1024px) 9rem, (min-width:768px) 7rem, 5rem"
                src={member.photo}
              />
            ) : (
              initials(name)
            )}
          </div>

          <div className="min-w-0 flex-1">
            <NameLine name={name} role={role} />
            <div
              aria-hidden="true"
              className="mt-4 h-px w-16 bg-alva-stone transition-[width] duration-(--duration-fill) ease-(--ease-brand) group-hover:w-full"
            />
            {hasContact ? (
              <ContactList
                className="mt-4 max-md:hidden"
                email={email}
                letters={{email: t("teamEmail"), phone: t("teamPhone"), title: t("teamContact")}}
                location={location}
                phone={phone}
                placeOrder={t("teamLocation")}
              />
            ) : null}
          </div>
        </div>

        {/* On mobile the header is too narrow for contact: it goes below. */}
        {hasContact ? (
          <ContactList
            className="mt-6 md:hidden"
            email={email}
            letters={{email: t("teamEmail"), phone: t("teamPhone"), title: t("teamContact")}}
            location={location}
            phone={phone}
            placeOrder={t("teamLocation")}
          />
        ) : null}

        {paragraphs.length > 0 ? (
          <div className="mt-[clamp(1.5rem,3vw,2.25rem)] grid max-w-[70ch] gap-5">
            {paragraphs.map((paragraph, index) => (
              <p className="text-body text-pretty" key={`${index}-${paragraph.slice(0, 40)}`}>
                <LocalizedText locale={locale} text={paragraph} />
              </p>
            ))}
          </div>
        ) : null}
      </article>
    </div>
  );
}

/**
 * Contact list: email → phone → location, stacked on mobile and in one
 * wrapping row from md. Empty values are omitted and each item uses an
 * sr-only label.
 */
function ContactList({
  email,
  location,
  phone,
  letters,
  placeOrder,
  className
}: {
  email: string;
  location: string;
  phone: string;
  letters: {email: string; phone: string; title: string};
  placeOrder: string;
  className?: string;
}) {
  const items = {
    location: location ? (
      <span className="min-w-0 break-words">
        <span className="sr-only">{placeOrder}: </span>
        {location}
      </span>
    ) : null,
    email: email ? (
      <a
        className="-my-1.5 min-w-0 rounded-sm py-1.5 break-words underline-offset-4 hover:underline focus-visible:underline"
        href={`mailto:${email}`}
      >
        <span className="sr-only">{letters.email}: </span>
        {email}
      </a>
    ) : null,
    phone: phone ? (
      <a
        className="-my-1.5 min-w-0 rounded-sm py-1.5 break-words underline-offset-4 hover:underline focus-visible:underline"
        href={`tel:${phone.replace(/[^\d+]/g, "")}`}
      >
        <span className="sr-only">{letters.phone}: </span>
        {phone}
      </a>
    ) : null
  };
  const order = ["email", "phone", "location"] as const;
  const icons = {location: "pin", email: "mail", phone: "phone"} as const;

  return (
    <ul
      aria-label={letters.title}
      className={`${className ?? ""} grid gap-2 text-ui-sm md:flex md:flex-wrap md:gap-x-6 md:gap-y-2`}
    >
      {order.map((key) =>
        items[key] ? (
          <li className="flex min-w-0 items-start gap-2" key={key}>
            <Icon name={icons[key]} />
            {items[key]}
          </li>
        ) : null
      )}
    </ul>
  );
}

/**
 * Name and role on one line. The role sits to the right of the name and wraps
 * below it when either is long; with no role only the name renders, so there
 * is no gap.
 */
function NameLine({name, role}: {name: string; role: string}) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
      <h3 className="min-w-0 text-profile-name break-words">{name}</h3>
      {role ? (
        <p className="min-w-0 font-mono text-eyebrow uppercase text-alva-sage break-words">
          {role}
        </p>
      ) : null}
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
