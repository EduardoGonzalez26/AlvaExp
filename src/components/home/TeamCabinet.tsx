"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent
} from "react";
import type { TeamMember } from "@/content/team";
import type { HomeContent, Locale } from "@/content/types";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { LocalizedText } from "@/components/ui/LocalizedText";
import { cn } from "@/lib/cn";
import { holdScrollAnchor } from "@/lib/scroll-anchor";

type Props = {
  /** Already filtered by visibility (getVisibleTeamMembers). */
  members: TeamMember[];
  locale: Locale;
  /** Link to the full team page, shown as the section call to action. */
  link: HomeContent["team"]["link"];
};

/**
 * Folder colours: three clearly distinct stops of the logo gradient, so
 * neighbouring folders never blend. Paper text clears AA on all of them
 * (lowest: green, 6.12:1).
 */
const COLORS = ["bg-alva-blue", "bg-alva-teal", "bg-alva-green"];

/** Gap of the round photo's ring, in the folder colour (same order). */
const RING_OFFSETS = [
  "ring-offset-alva-blue",
  "ring-offset-alva-teal",
  "ring-offset-alva-green",
];

/** Folders shown before the "show more" control. */
const INITIAL_VISIBLE = 6;

/** Avatars in the call to action before the "+N" counter. */
const AVATARS = 4;

/**
 * Tab position per folder (left, centre, right), like a filing cabinet.
 * On mobile every tab spans the full width so long roles fit on one line;
 * from md the tab slides across. The body corner under a flush tab is squared
 * so tab and body read as one.
 */
const TABS = [
  { row: "md:justify-start", body: "md:rounded-tl-none" },
  { row: "md:justify-center", body: "" },
  { row: "md:justify-end", body: "md:rounded-tr-none" },
] as const;

/** Max tilt in degrees across the folder; the CSS handles the lift. */
const TILT = 3;

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase())
    .join("");
}

/**
 * Home team as a filing cabinet: one folder per member, stacked, each with a
 * tab carrying name and role. Every folder (but the last) runs on under the
 * next one, so the folder behind shows beside each tab and a closed folder
 * can lift without opening gaps. A tab opens its folder (accordion, one at a
 * time) to show photo, summary, location and contact. All start closed.
 * Keyboard: Enter/Space toggle, ↑/↓/Home/End move between tabs.
 */
export function TeamCabinet({ members, locale, link }: Props) {
  const t = useTranslations("Ui");
  const baseId = useId();
  const listId = `${baseId}-list`;
  const [open, setOpen] = useState<number | null>(null);
  // Folder that closes without animation, so the one opened below it stays put.
  const [instantClose, setInstantClose] = useState<number | null>(null);
  const [showAll, setShowAll] = useState(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const anchor = useRef<{ index: number; top: number } | null>(null);
  const focusFirstExtra = useRef(false);

  const hasMore = members.length > INITIAL_VISIBLE;
  const expanded = hasMore && showAll;
  const shownCount = expanded
    ? members.length
    : Math.min(INITIAL_VISIBLE, members.length);

  useEffect(() => {
    if (!expanded || !focusFirstExtra.current) return;
    focusFirstExtra.current = false;
    // First new folder that has a button; otherwise stay on "show less".
    tabs.current.slice(INITIAL_VISIBLE).find(Boolean)?.focus();
  }, [expanded]);

  // Opening a folder below the open one collapses that one at once; scroll by
  // the same amount so the tab that was clicked does not jump away.
  useLayoutEffect(() => {
    const target = anchor.current;
    anchor.current = null;
    if (!target) return;
    const tab = tabs.current[target.index];
    if (!tab) return;
    const delta = tab.getBoundingClientRect().top - target.top;
    if (Math.abs(delta) > 1) {
      window.scrollBy({ top: delta, behavior: "instant" });
    }
  }, [open]);

  if (members.length === 0) {
    return null;
  }

  function toggleFolder(index: number) {
    // Otherwise scroll anchoring picks the section's wave and drifts the page.
    holdScrollAnchor();

    if (open === index) {
      setInstantClose(null);
      setOpen(null);
      return;
    }
    const tab = tabs.current[index];
    if (open !== null && open < index && tab) {
      anchor.current = { index, top: tab.getBoundingClientRect().top };
      setInstantClose(open);
    } else {
      setInstantClose(null);
    }
    setOpen(index);
  }

  function onFolderPointerMove(event: ReactPointerEvent<HTMLLIElement>) {
    if (event.pointerType === "touch") return;
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    el.style.setProperty("--folder-rx", `${((0.5 - y) * TILT).toFixed(2)}deg`);
    el.style.setProperty("--folder-ry", `${((x - 0.5) * TILT).toFixed(2)}deg`);
  }

  function resetFolderTilt(event: ReactPointerEvent<HTMLLIElement>) {
    const el = event.currentTarget;
    el.style.removeProperty("--folder-rx");
    el.style.removeProperty("--folder-ry");
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    // Only folders with details have a button; static tabs are skipped.
    const order = tabs.current
      .slice(0, shownCount)
      .flatMap((node, i) => (node ? [i] : []));
    const at = order.indexOf(index);
    const target =
      event.key === "ArrowDown"
        ? order[Math.min(at + 1, order.length - 1)]
        : event.key === "ArrowUp"
          ? order[Math.max(at - 1, 0)]
          : event.key === "Home"
            ? order[0]
            : event.key === "End"
              ? order[order.length - 1]
              : undefined;
    if (target === undefined) return;
    event.preventDefault();
    tabs.current[target]?.focus();
  }

  function toggleShowAll() {
    if (expanded) {
      setShowAll(false);
      if (open !== null && open >= INITIAL_VISIBLE) setOpen(null);
      return;
    }
    focusFirstExtra.current = true;
    setShowAll(true);
  }

  const avatars = members.slice(0, AVATARS);
  const extraAvatars = members.length - avatars.length;

  return (
    <div className="grid" data-m="reveal">
      <ol
        className="grid [--folder-tail:4.5rem] md:[--folder-tail:5.5rem]"
        id={listId}
      >
        {members.slice(0, shownCount).map((member, index) => {
          const isOpen = open === index;
          const isLast = index === shownCount - 1;
          const tab = TABS[index % TABS.length] ?? { row: "", body: "" };
          const color = COLORS[index % COLORS.length];
          const name = member.name[locale];
          const role = member.role[locale].trim();
          const location = member.location[locale].trim();
          const summary = member.summary[locale].trim();
          const email = member.email.trim();
          const phone = member.phone.trim();
          const hasMeta = Boolean(location || email || phone);
          // A member with nothing to show keeps a static tab: no empty panel.
          const hasDetails = Boolean(member.photo || summary || hasMeta);
          const interactive = hasDetails && !isOpen;
          const panelId = `${baseId}-panel-${index}`;
          const tabId = `${baseId}-tab-${index}`;
          const tabClass = cn(
            "relative z-10 -mb-px flex min-h-14 w-full items-center gap-4 rounded-t-xl px-5 py-2 text-left text-alva-paper md:min-h-16",
            color,
          );
          // Name first for screen readers; the file label (nº · role) shows above it.
          const label = (
            <span className="flex min-w-0 flex-1 flex-col-reverse">
              <span className="block font-serif text-card-title break-words">
                {name}
              </span>
              <span className="block font-mono text-eyebrow uppercase break-words">
                <span aria-hidden="true" className="tabular-nums">
                  {String(index + 1).padStart(2, "0")}
                  {/* Keep "03 ·" together if the role wraps to its own line. */}
                  {role ? "\u00a0· " : ""}
                </span>
                {role}
              </span>
            </span>
          );

          return (
            <li
              className={cn(
                "team-folder flex flex-col",
                index > 0 && "-mt-(--folder-tail)",
                // The front folder is at least as tall as the tail it covers,
                // so nothing behind peeks out under it or at its corners.
                isLast && "min-h-[calc(var(--folder-tail)+0.75rem)] md:min-h-[calc(var(--folder-tail)+1.25rem)]",
              )}
              data-lift={interactive || undefined}
              data-surface="dark"
              key={member.id}
              onPointerCancel={interactive ? resetFolderTilt : undefined}
              onPointerLeave={interactive ? resetFolderTilt : undefined}
              onPointerMove={interactive ? onFolderPointerMove : undefined}
            >
              <h3 className={cn("flex", tab.row)}>
                <span className="block w-full md:w-[min(26rem,42%)]">
                  {hasDetails ? (
                    <button
                      aria-controls={panelId}
                      aria-expanded={isOpen}
                      className={cn(
                        tabClass,
                        "cursor-pointer focus-visible:outline-offset-[-6px]",
                      )}
                      id={tabId}
                      onClick={() => toggleFolder(index)}
                      onKeyDown={(event) => onKeyDown(event, index)}
                      ref={(node) => {
                        tabs.current[index] = node;
                      }}
                      type="button"
                    >
                      {label}
                      <Plus open={isOpen} />
                    </button>
                  ) : (
                    <span
                      className={tabClass}
                      ref={() => {
                        tabs.current[index] = null;
                      }}
                    >
                      {label}
                    </span>
                  )}
                </span>
              </h3>

              <div
                className={cn(
                  "relative flex-1 rounded-xl text-alva-paper max-md:rounded-t-none",
                  color,
                  tab.body,
                  interactive && "cursor-pointer",
                )}
                onClick={interactive ? () => toggleFolder(index) : undefined}
              >
                {hasDetails ? (
                <div
                  aria-labelledby={tabId}
                  className={cn(
                    "grid",
                    index === instantClose && !isOpen
                      ? "transition-none"
                      : "transition-[grid-template-rows,visibility] duration-(--duration-fill) ease-(--ease-brand) motion-reduce:transition-none",
                    isOpen
                      ? "visible grid-rows-[1fr]"
                      : "invisible grid-rows-[0fr]",
                  )}
                  id={panelId}
                  role="region"
                >
                  <div className="min-h-0 overflow-hidden">
                    <div
                      className={cn(
                        "grid items-start gap-x-5 gap-y-5 p-[clamp(1.25rem,3vw,2.5rem)] md:gap-x-[clamp(1.5rem,3vw,2.5rem)]",
                        member.photo
                          ? "grid-cols-[5rem_minmax(0,1fr)] md:grid-cols-[8rem_minmax(0,1fr)] lg:grid-cols-[9rem_minmax(0,1fr)_minmax(12rem,16rem)] xl:grid-cols-[10rem_minmax(0,1fr)_minmax(12rem,17rem)]"
                          : "grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(12rem,17rem)]",
                      )}
                    >
                      {member.photo ? (
                        <div className={cn("relative col-start-1 row-start-1 aspect-square w-full overflow-hidden rounded-full bg-alva-navy/40 ring-2 ring-alva-paper/70 ring-offset-4 md:row-span-2 lg:row-span-1", RING_OFFSETS[index % RING_OFFSETS.length])}>
                          {/* The name is in the tab right above; no need to announce it twice. */}
                          <Image
                            alt=""
                            className="object-cover"
                            fill
                            sizes="(min-width:1280px) 10rem, (min-width:1024px) 9rem, (min-width:768px) 8rem, 5rem"
                            src={member.photo}
                          />
                        </div>
                      ) : null}

                      {summary ? (
                        <p
                          className={cn(
                            "max-w-[62ch] text-body text-pretty",
                            member.photo
                              ? "col-span-2 row-start-2 md:col-span-1 md:col-start-2 md:row-start-1"
                              : "row-start-2 lg:row-start-1",
                          )}
                        >
                          <LocalizedText locale={locale} text={summary} />
                        </p>
                      ) : null}

                      {hasMeta ? (
                        <dl
                          className={cn(
                            "grid min-w-0 content-start gap-3 text-ui-sm",
                            // Without a summary the meta takes its place.
                            !summary
                              ? member.photo
                                ? "col-start-2 row-start-1"
                                : "row-start-1 lg:col-span-2"
                              : member.photo
                                ? "col-start-2 row-start-1 md:row-start-2 lg:col-start-3 lg:row-start-1"
                                : "row-start-1 lg:col-start-2",
                            summary &&
                              "lg:border-l lg:border-alva-paper/20 lg:pl-6",
                          )}
                        >
                          {location ? (
                            <div className="min-w-0">
                              <dt className="sr-only">{t("teamLocation")}</dt>
                              <dd className="font-mono text-eyebrow uppercase">
                                {location}
                              </dd>
                            </div>
                          ) : null}
                          {email ? (
                            <div className="min-w-0">
                              <dt className="sr-only">{t("teamEmail")}</dt>
                              <dd>
                                <a
                                  className="inline-flex min-h-6 items-center break-all underline decoration-alva-paper/50 underline-offset-4 hover:decoration-alva-paper"
                                  href={`mailto:${email}`}
                                >
                                  {email}
                                </a>
                              </dd>
                            </div>
                          ) : null}
                          {phone ? (
                            <div className="min-w-0">
                              <dt className="sr-only">{t("teamPhone")}</dt>
                              <dd>
                                <a
                                  className="inline-flex min-h-6 items-center underline decoration-alva-paper/50 underline-offset-4 hover:decoration-alva-paper"
                                  href={`tel:${phone.replace(/[^\d+]/g, "")}`}
                                >
                                  {phone}
                                </a>
                              </dd>
                            </div>
                          ) : null}
                        </dl>
                      ) : null}
                    </div>
                  </div>
                </div>
                ) : null}
                {/* Visible band of a closed folder. */}
                <div
                  aria-hidden="true"
                  className={cn(isOpen ? "h-0" : "h-3 md:h-5")}
                />
                {/* Runs on under the next folder (its negative margin), so the
                    colour beside each tab is this folder and a lifted folder
                    never shows paper. As tall as a tab with a wrapped role. */}
                {isLast ? null : (
                  <div aria-hidden="true" className="h-(--folder-tail)" />
                )}
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-[clamp(1.75rem,4vw,2.5rem)] flex flex-wrap items-center justify-between gap-x-8 gap-y-6">
        {hasMore ? (
          <button
            aria-controls={listId}
            aria-expanded={expanded}
            className="group inline-flex min-h-11 items-center gap-2.5 rounded-lg text-ui text-alva-blue transition-colors duration-150 hover:text-alva-green"
            onClick={toggleShowAll}
            type="button"
          >
            <span className="bg-brand-gradient-x bg-[length:100%_1px] bg-bottom bg-no-repeat pb-1 transition-[background-size] duration-300 ease-(--ease-brand) group-hover:bg-[length:100%_2px]">
              {expanded
                ? t("teamShowLess")
                : t("teamShowAll", { count: members.length - INITIAL_VISIBLE })}
            </span>
            <Chevron up={expanded} />
          </button>
        ) : (
          <span />
        )}

        <div className="flex flex-wrap items-center gap-x-5 gap-y-4 max-sm:w-full">
          <div aria-hidden="true" className="flex items-center">
            <span className="flex -space-x-3">
              {avatars.map((member, index) => (
                <span
                  className={cn(
                    "relative grid size-11 place-items-center overflow-hidden rounded-full font-mono text-eyebrow text-alva-paper ring-2 ring-alva-paper",
                    COLORS[index % COLORS.length],
                  )}
                  key={member.id}
                >
                  {member.photo ? (
                    <Image
                      alt=""
                      className="object-cover"
                      fill
                      sizes="2.75rem"
                      src={member.photo}
                    />
                  ) : (
                    initials(member.name[locale])
                  )}
                </span>
              ))}
              {extraAvatars > 0 ? (
                <span className="relative grid size-11 place-items-center rounded-full bg-alva-paper font-mono text-eyebrow text-alva-blue ring-2 ring-alva-blue/15">
                  +{extraAvatars}
                </span>
              ) : null}
            </span>
            <span className="ml-3 font-mono text-eyebrow text-alva-blue uppercase">
              {t("teamPeople", { count: members.length })}
            </span>
          </div>
          <ButtonLink className="max-sm:w-full" href={link.href} size="large">
            {link.label}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}

/** Plus that turns into a cross when the folder is open. */
function Plus({ open }: { open: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "size-5 shrink-0 transition-[rotate] duration-(--duration-fill) ease-(--ease-brand) motion-reduce:transition-none",
        open && "rotate-45",
      )}
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

/** Chevron for the "show more / less" control. */
function Chevron({ up }: { up: boolean }) {
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "size-4 shrink-0 transition-[rotate] duration-(--duration-fill) ease-(--ease-brand) motion-reduce:transition-none",
        up && "rotate-180",
      )}
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}
