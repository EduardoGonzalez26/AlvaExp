"use client";

import Image from "next/image";
import {useId, useRef, useState, type KeyboardEvent} from "react";
import type {TeamMember} from "@/content/team";
import type {Locale} from "@/content/types";
import {LocalizedText} from "@/components/ui/LocalizedText";
import {cn} from "@/lib/cn";

type Props = {
  /** Already filtered by visibility (getVisibleTeamMembers). */
  members: TeamMember[];
  locale: Locale;
};

/**
 * Folder colours: three clearly distinct stops of the logo gradient, so
 * neighbouring folders never blend. Paper text clears AA on all of them
 * (lowest: green, 6.12:1).
 */
const COLORS = ["bg-alva-blue", "bg-alva-teal", "bg-alva-green"];

/**
 * Tab position per folder (left, centre, right), like a real filing cabinet.
 * Below md the stagger is a short indent; from md the tab slides across.
 * The body corner under a flush tab is squared so tab and body read as one.
 */
const TABS = [
  {row: "justify-start", body: "rounded-tl-none"},
  {row: "pl-6 md:justify-center md:pl-0", body: ""},
  {row: "pl-12 md:justify-end md:pl-0", body: "rounded-tr-none"}
] as const;

/**
 * Home team as a filing cabinet: one folder per member, stacked, each with a
 * tab carrying name and role. A tab opens its folder (accordion, one at a
 * time) to show photo, location and the home summary. All start closed.
 * Keyboard: Enter/Space toggle, ↑/↓/Home/End move between tabs.
 */
export function TeamCabinet({members, locale}: Props) {
  const baseId = useId();
  const [open, setOpen] = useState<number | null>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  if (members.length === 0) {
    return null;
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = members.length - 1;
    const target =
      event.key === "ArrowDown"
        ? Math.min(index + 1, last)
        : event.key === "ArrowUp"
          ? Math.max(index - 1, 0)
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? last
              : null;
    if (target === null) return;
    event.preventDefault();
    tabs.current[target]?.focus();
  }

  return (
    <ol className="grid" data-m="reveal">
      {members.map((member, index) => {
        const isOpen = open === index;
        const isLast = index === members.length - 1;
        const tab = TABS[index % TABS.length] ?? {row: "", body: ""};
        const color = COLORS[index % COLORS.length];
        const name = member.name[locale];
        const role = member.role[locale].trim();
        const location = member.location[locale].trim();
        const summary = member.summary[locale].trim();
        const panelId = `${baseId}-panel-${index}`;
        const tabId = `${baseId}-tab-${index}`;

        return (
          <li
            className="transition-[translate] duration-[420ms] ease-(--ease-brand) has-[button:focus-visible]:-translate-y-1 has-[button:hover]:-translate-y-1 motion-reduce:transition-none"
            data-surface="dark"
            key={member.id}
          >
            <h3 className={cn("flex", tab.row)}>
              <button
                aria-controls={panelId}
                aria-expanded={isOpen}
                className={cn(
                  // The soft shadow lifts the tab off the band of the folder above.
                  "flex min-h-18 w-[calc(100%-3rem)] items-center gap-4 rounded-t-xl px-5 py-3 text-left text-alva-paper shadow-[0_-6px_14px_-8px_color-mix(in_srgb,var(--color-alva-navy)_55%,transparent)] focus-visible:outline-offset-[-6px] md:min-h-20 md:w-[min(26rem,42%)]",
                  color
                )}
                id={tabId}
                onClick={() => setOpen(isOpen ? null : index)}
                onKeyDown={(event) => onKeyDown(event, index)}
                ref={(node) => {
                  tabs.current[index] = node;
                }}
                type="button"
              >
                {/* Name first for screen readers; the file label (nº · role) shows above it. */}
                <span className="flex min-w-0 flex-1 flex-col-reverse gap-0.5">
                  <span className="block font-serif text-card-title break-words">{name}</span>
                  <span className="block font-mono text-eyebrow uppercase break-words">
                    <span aria-hidden="true" className="tabular-nums">
                      {String(index + 1).padStart(2, "0")}
                      {/* Keep "03 ·" together if the role wraps to its own line. */}
                      {role ? "\u00a0· " : ""}
                    </span>
                    {role}
                  </span>
                </span>
                <Plus open={isOpen} />
              </button>
            </h3>

            <div
              className={cn(
                "rounded-xl text-alva-paper",
                color,
                tab.body,
                // Closed folders show a band of their body under the tab;
                // only the last one keeps its bottom corners.
                !isLast && "rounded-b-none"
              )}
            >
              <div
                aria-labelledby={tabId}
                className={cn(
                  "grid transition-[grid-template-rows,visibility] duration-(--duration-fill) ease-(--ease-brand) motion-reduce:transition-none",
                  isOpen ? "visible grid-rows-[1fr]" : "invisible grid-rows-[0fr]"
                )}
                id={panelId}
                role="region"
              >
                <div className="min-h-0 overflow-hidden">
                  <div className="grid gap-6 p-[clamp(1.25rem,3vw,2.5rem)] md:grid-cols-[minmax(0,14rem)_minmax(0,1fr)] md:gap-[clamp(1.5rem,3vw,2.5rem)]">
                    {member.photo ? (
                      <div className="relative aspect-square w-28 overflow-hidden rounded-lg bg-alva-navy/40 md:aspect-[4/5] md:w-auto">
                        {/* The name is in the tab right above; no need to announce it twice. */}
                        <Image
                          alt=""
                          className="object-cover"
                          fill
                          sizes="(min-width:768px) 14rem, 7rem"
                          src={member.photo}
                        />
                      </div>
                    ) : null}
                    <div className={cn("min-w-0", !member.photo && "md:col-span-2")}>
                      {location ? (
                        <p className="font-mono text-eyebrow uppercase">{location}</p>
                      ) : null}
                      {summary ? (
                        <p className="mt-3 max-w-[62ch] text-body text-pretty first:mt-0">
                          <LocalizedText locale={locale} text={summary} />
                        </p>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>
              {/* Visible band of a closed folder. */}
              <div aria-hidden="true" className={cn(isOpen ? "h-0" : "h-5")} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/** Plus that turns into a cross when the folder is open. */
function Plus({open}: {open: boolean}) {
  return (
    <svg
      aria-hidden="true"
      className={cn(
        "size-5 shrink-0 transition-[rotate] duration-(--duration-fill) ease-(--ease-brand) motion-reduce:transition-none",
        open && "rotate-45"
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
