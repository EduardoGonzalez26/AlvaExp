import Image from "next/image";
import {useTranslations} from "next-intl";
import type {TeamMember} from "@/content/team";
import type {Locale} from "@/content/types";
import {LocalizedText} from "./LocalizedText";

export type TeamVariant = "summary" | "bio";
export type TeamCardLayout = "default" | "ring";

type Props = {
  member: TeamMember;
  /** Home uses the short summary; About uses the full bio. */
  variant: TeamVariant;
  locale: Locale;
  /** `sizes` for the photo; the layout that places the card knows its width. */
  sizes?: string;
  /**
   * "default": stacked card used by the 1–2 member grid. "ring": two-column
   * card used only by the 3D ring (photo and details left, name and bio right).
   */
  layout?: TeamCardLayout;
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
  sizes = "(min-width:768px) 50vw, 100vw",
  layout = "default"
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

  const photo = member.photo ? (
    <div
      className={
        layout === "ring"
          ? "relative mb-6 aspect-[3/2] overflow-hidden rounded-lg bg-alva-navy/40 lg:aspect-auto lg:h-[clamp(17rem,30vw,26rem)]"
          : "relative mb-6 aspect-[4/3] overflow-hidden rounded-lg bg-alva-navy/40"
      }
    >
      <Image
        alt={name}
        className="object-cover"
        fill
        sizes={sizes}
        src={member.photo}
      />
    </div>
  ) : null;

  const bio = (
    <div className="mt-6 grid gap-5">
      {paragraphs.map((paragraph, index) => (
        <p className="text-body text-pretty" key={`${index}-${paragraph.slice(0, 40)}`}>
          <LocalizedText locale={locale} text={paragraph} />
        </p>
      ))}
    </div>
  );

  if (layout === "ring") {
    /*
     * Ring card. DOM: name first for screen readers, then the rest. On mobile
     * the two `contents` wrappers dissolve and `order` puts the photo first,
     * then name + role, hairline, contact and bio. From lg the wrappers become
     * real columns: photo + contact on the left (36%), name + role and bio on
     * the right.
     */
    return (
      <div className="group relative h-full pt-3">
        <div
          aria-hidden="true"
          className="absolute inset-x-4 top-0 h-8 rounded-t-xl bg-alva-sage transition-[translate,background-color] duration-[420ms] ease-(--ease-brand) group-hover:-translate-y-1.5 group-hover:bg-alva-green md:right-1/3"
        />
        <article
          data-surface="dark"
          className="folder grid h-full grid-cols-1 p-[clamp(1.5rem,2.5vw,2.75rem)] text-alva-paper lg:grid-cols-[36%_1fr] lg:items-start lg:gap-x-[clamp(1.5rem,3vw,2.5rem)]"
        >
          <span aria-hidden="true" className="folder-surface bg-alva-blue" />
          <span aria-hidden="true" className="folder-flap bg-alva-sage" />

          <div className="contents lg:order-2 lg:block lg:min-w-0">
            <NameLine className="order-2" name={name} role={role} />
            <div
              aria-hidden="true"
              className="order-3 mt-5 h-px w-16 bg-alva-stone transition-[width] duration-(--duration-fill) ease-(--ease-brand) group-hover:w-full"
            />
            <div className="order-5">{bio}</div>
          </div>

          <div className="contents lg:order-1 lg:block">
            {photo ? <div className="order-1">{photo}</div> : null}
            {hasContact ? (
              <div className="order-4 mt-5 lg:mt-0">
                <ContactList
                  email={email}
                  letters={{email: t("teamEmail"), phone: t("teamPhone"), title: t("teamContact")}}
                  location={location}
                  phone={phone}
                  placeOrder={t("teamLocation")}
                  ring
                />
              </div>
            ) : null}
          </div>
        </article>
      </div>
    );
  }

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
        {photo}
        <NameLine name={name} role={role} />
        <div
          aria-hidden="true"
          className="mt-5 h-px w-16 bg-alva-stone transition-[width] duration-(--duration-fill) ease-(--ease-brand) group-hover:w-full"
        />
        {hasContact ? (
          <ContactList
            email={email}
            letters={{email: t("teamEmail"), phone: t("teamPhone"), title: t("teamContact")}}
            location={location}
            phone={phone}
            placeOrder={t("teamLocation")}
            spacing="mt-5"
          />
        ) : null}
        {bio}
      </article>
    </div>
  );
}

/**
 * Contact list. The ring shows email → phone → location, the default card
 * keeps location → email → phone. Empty values are omitted and each item uses
 * an sr-only label.
 */
function ContactList({
  email,
  location,
  phone,
  letters,
  placeOrder,
  ring = false,
  spacing
}: {
  email: string;
  location: string;
  phone: string;
  letters: {email: string; phone: string; title: string};
  placeOrder: string;
  ring?: boolean;
  spacing?: string;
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
  const order = ring
    ? (["email", "phone", "location"] as const)
    : (["location", "email", "phone"] as const);
  const icons = {location: "pin", email: "mail", phone: "phone"} as const;

  return (
    <ul aria-label={letters.title} className={`${spacing ?? ""} grid gap-2 text-ui-sm`}>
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
 * is no gap. `className` carries the mobile `order` of the ring layout.
 */
function NameLine({
  name,
  role,
  className
}: {
  name: string;
  role: string;
  className?: string;
}) {
  return (
    <div className={`flex flex-wrap items-baseline gap-x-4 gap-y-1 ${className ?? ""}`}>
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
