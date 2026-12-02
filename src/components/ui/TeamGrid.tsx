"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent
} from "react";
import {useTranslations} from "next-intl";
import type {TeamMember} from "@/content/team";
import type {Locale} from "@/content/types";
import {cn} from "@/lib/cn";
import {ProfileCard, type TeamVariant} from "./ProfileCard";

type Props = {
  /** Already filtered by visibility (getVisibleTeamMembers). */
  members: TeamMember[];
  variant: TeamVariant;
  locale: Locale;
};

/** Ring mode starts at this many visible members. */
const RING_MIN = 3;

/** Horizontal travel (px) that turns a pointer drag into a swipe. */
const SWIPE_THRESHOLD = 40;

/** Pointer travel (px) before a gesture is classified as horizontal or vertical. */
const INTENT_SLOP = 8;

/** Drag distance, as a fraction of the card width, that equals one ring step. */
const DRAG_STEP = 0.9;

/** Accumulated horizontal wheel delta (px) that triggers one step. */
const WHEEL_THRESHOLD = 50;

/** Quiet time (ms) that ends a trackpad gesture, inertia included. */
const WHEEL_IDLE = 150;

/** Card width; the ring radius is derived from it in CSS (see ringRadius). */
const RING_SIZES = "(min-width:1024px) 24vw, 65vw";

const ARROW_CLASS =
  "inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-alva-blue/30 text-alva-blue transition-colors duration-200 ease-(--ease-brand) hover:bg-alva-blue hover:text-alva-paper";

/**
 * Team layout. One member: a centered card. Two: a responsive two-column
 * grid. Three or more: a 3D ring carousel (TeamRing) with arrows, dots,
 * keyboard and swipe, no autoplay.
 */
export function TeamGrid({members, variant, locale}: Props) {
  const count = members.length;

  if (count === 0) {
    return null;
  }

  if (count < RING_MIN) {
    return (
      <div
        className={cn(
          "grid gap-6 lg:gap-8",
          count === 1 && "mx-auto max-w-2xl",
          count === 2 && "md:grid-cols-2"
        )}
        data-m="stagger"
      >
        {members.map((member) => (
          <ProfileCard
            key={member.id}
            locale={locale}
            member={member}
            sizes={count === 1 ? "(min-width:768px) 42rem, 100vw" : undefined}
            variant={variant}
          />
        ))}
      </div>
    );
  }

  return <TeamRing locale={locale} members={members} variant={variant} />;
}

/**
 * Ring radius as a multiple of the card width. With three cards the radius
 * barely changes the peek on its own: at perspective 1600 the side cards are
 * compressed to ~0.7 and stay hidden behind the front one. 1.8 W with the
 * 2200px perspective (see the stage) shows about half of each side card at
 * 1440. From four cards the angles are wider, so the compact 1.05 W minimum
 * (chord 2R·sin(π/n) wider than a card) is enough.
 */
function ringRadius(count: number) {
  const minimum = count <= 3 ? 1.8 : 1.05;
  return Math.max(minimum, 0.6 / Math.sin(Math.PI / count));
}

/** Rounded so server and client serialize the exact same style strings. */
function fixed(value: number) {
  return Number(value.toFixed(3));
}

/**
 * Geometry of one card on the ring.
 *
 * `slot` is the card's continuous offset from the front, in steps
 * (index − position). `position` only ever grows or shrinks by one per move,
 * so every card rotates by exactly one step in the same direction: going
 * from the last member to the first turns the short way, with no rewind.
 *
 * Transform, read right to left from the card's point of view:
 *   translateZ(-R - push)     moves the ring centre back so the front card
 *                             sits at z = 0 (scale 1, layout position);
 *                             `push` (0.3 W per unit of distance) sinks the
 *                             side cards further back for extra depth;
 *   rotateY(θ) translateZ(R)  places the card on the circle at angle θ;
 *   rotateY(-θ + yaw)         cancels the orbit angle and keeps a small
 *                             yaw = 26°·sin θ, so side cards turn along the
 *                             ring but their face always points forward
 *                             (never the reverse). sin is periodic, so the
 *                             yaw is continuous even when θ passes ±180°;
 *   scale(s)                  extra shrink by angular distance on top of
 *                             the perspective.
 *
 * With three cards at 120° the side cards sit almost entirely behind the
 * front one (only ~98px peek at 1440). A horizontal squeeze of the orbit
 * (--ring-squeeze, 0.5, 0.35 from xl) brings them inward so they overlap the
 * front card and still show ~200px of their face: the orbit becomes an
 * ellipse, matching the decorative hairline below. The squeeze is zero at the
 * front (sin θ) and only applies to three-card rings; larger rings have wider
 * angles and do not need it.
 *
 * Side cards keep the brand blue (opacity ~0.87 instead of a wash over the
 * paper background) and are dimmed with brightness, so depth reads as
 * distance, not as fading. Every term depends on |wrapped θ|, which is
 * continuous, so nothing jumps mid-transition.
 */
function ringPose(slot: number, count: number) {
  const step = 360 / count;
  const theta = slot * step;
  const radians = (theta * Math.PI) / 180;
  // Normalized angular distance from the front: 0 (front) .. 1 (back).
  const wrapped = ((((theta + 180) % 360) + 360) % 360) - 180;
  const distance = Math.abs(wrapped) / 180;
  const yaw = 26 * Math.sin(radians);
  // Positive on both sides: moves either side card toward the centre.
  const squeeze = count <= 3 ? "var(--ring-squeeze)" : "0";
  const shift = -Math.sin(radians);

  return {
    distance,
    style: {
      transform: `translateX(calc(var(--card-w) * ${squeeze} * ${fixed(shift)})) translateZ(calc(var(--ring-r) * -1 - var(--card-w) * ${fixed(0.3 * distance)})) rotateY(${fixed(theta)}deg) translateZ(var(--ring-r)) rotateY(${fixed(-theta + yaw)}deg) scale(${fixed(1 - 0.27 * distance)})`,
      // Cards near the back are hidden so large teams do not clutter.
      opacity: distance > 0.8 ? 0 : fixed(1 - 0.2 * distance),
      filter: `brightness(${fixed(1 - 0.3 * distance)})`,
      // Depth is sorted by preserve-3d; z-index only matters if a browser
      // flattens the scene.
      zIndex: Math.round(100 - distance * 100)
    } satisfies CSSProperties
  };
}

function TeamRing({members, variant, locale}: Props) {
  const t = useTranslations("Ui");
  const count = members.length;
  // Unbounded step counter; the active member is position mod count.
  const [position, setPosition] = useState(0);
  // Live pointer drag, in px (null when idle). While set, the ring follows
  // the pointer with transitions off.
  const [dragX, setDragX] = useState<{dx: number; width: number} | null>(null);
  const drag = useRef<{
    x: number;
    y: number;
    id: number;
    width: number;
    axis: "x" | "y" | null;
  } | null>(null);
  const suppressClick = useRef(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const active = ((position % count) + count) % count;

  /*
   * Trackpad: a two-finger horizontal swipe arrives as wheel events with
   * deltaX, not as pointer events. Only horizontal-dominant events are
   * claimed (preventDefault), so vertical page scroll is untouched. Deltas
   * add up to WHEEL_THRESHOLD, then the ring moves ONE step and locks until
   * the gesture goes quiet for WHEEL_IDLE ms, so trackpad inertia cannot skip
   * several cards. Natural direction: content pushed left (deltaX > 0) shows
   * the next member. React's onWheel is passive, hence addEventListener.
   */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    let total = 0;
    let locked = false;
    let idle: ReturnType<typeof setTimeout> | undefined;

    function onWheel(event: WheelEvent) {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      event.preventDefault();
      clearTimeout(idle);
      idle = setTimeout(() => {
        total = 0;
        locked = false;
      }, WHEEL_IDLE);
      if (locked) return;
      // deltaMode 1 = lines; approximate one line as 16px.
      total += event.deltaMode === 1 ? event.deltaX * 16 : event.deltaX;
      if (Math.abs(total) >= WHEEL_THRESHOLD) {
        locked = true;
        const step = total > 0 ? 1 : -1;
        total = 0;
        setPosition((current) => current + step);
      }
    }

    stage.addEventListener("wheel", onWheel, {passive: false});
    return () => {
      stage.removeEventListener("wheel", onWheel);
      clearTimeout(idle);
    };
  }, []);

  function move(delta: number) {
    setPosition((current) => current + delta);
  }

  function goTo(index: number) {
    let delta = (((index - active) % count) + count) % count;
    if (delta > count / 2) delta -= count;
    if (delta !== 0) move(delta);
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      move(1);
    }
  }

  /*
   * Pointer drag (mouse, touch, pen). The first INTENT_SLOP px decide the
   * axis: vertical lets the page scroll (touch-action: pan-y already hands
   * it to the browser on touch), horizontal captures the pointer and the
   * ring follows it live, one step per DRAG_STEP card widths. On release it
   * settles on the nearest card: at least one step once past the swipe
   * threshold (40px or 20% of the card, whichever is smaller).
   */
  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    // Primary button only (ignores right and middle clicks).
    if (!event.isPrimary || event.button !== 0) return;
    suppressClick.current = false;
    const card = event.currentTarget.firstElementChild as HTMLElement | null;
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      id: event.pointerId,
      width: card?.offsetWidth || event.currentTarget.offsetWidth,
      axis: null
    };
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId || start.axis === "y") return;
    const dx = event.clientX - start.x;
    if (start.axis === null) {
      const dy = event.clientY - start.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < INTENT_SLOP) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        start.axis = "y";
        return;
      }
      start.axis = "x";
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    setDragX({dx, width: start.width});
  }

  function endDrag(event: PointerEvent<HTMLDivElement>, cancelled: boolean) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    drag.current = null;
    if (start.axis !== "x") return;
    const dx = event.clientX - start.x;
    // Any horizontal drag swallows the click that follows it (side cards,
    // links), even if it falls short of a step.
    suppressClick.current = true;
    const threshold = Math.min(SWIPE_THRESHOLD, start.width * 0.2);
    let steps = 0;
    if (!cancelled && Math.abs(dx) >= threshold) {
      const fraction = -dx / (start.width * DRAG_STEP);
      steps = Math.sign(fraction) * Math.max(1, Math.round(Math.abs(fraction)));
    }
    // Same render: transitions come back on and the ring settles from the
    // dragged pose to the target (instant with reduced motion).
    setDragX(null);
    if (steps !== 0) move(steps);
  }

  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (!suppressClick.current) return;
    suppressClick.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  // Fractional ring offset while dragging: dragging left (dx < 0) turns the
  // ring toward the next member, exactly like a released swipe.
  const dragging = dragX !== null;
  const dragSteps = dragX === null ? 0 : -dragX.dx / (dragX.width * DRAG_STEP);

  const activeName = members[active]?.name[locale] ?? "";

  return (
    <div
      aria-label={t("teamCarousel")}
      aria-roledescription="carousel"
      // Bleeds into the gutters so side cards reach the edge, then clips the
      // horizontal overflow (clip, unlike hidden, keeps the y axis visible
      // and creates no scroll container).
      className="-mx-gutter overflow-x-clip px-gutter [--card-w:88vw] md:[--card-w:65vw]"
      data-m="reveal"
      onKeyDown={onKeyDown}
      role="region"
    >
      {/*
       * Controls sit above the ring, 16px over the sage tab of the front card
       * (cards are top-aligned in the stage), and come first in reading order.
       */}
      <div className="flex items-center justify-center gap-2 mb-4">
        <button
          aria-label={t("teamPrevious")}
          className={ARROW_CLASS}
          onClick={() => move(-1)}
          type="button"
        >
          <Arrow direction="previous" />
        </button>
        <div className="flex flex-wrap items-center justify-center">
          {members.map((member, index) => (
            <button
              aria-current={index === active ? "true" : undefined}
              aria-label={member.name[locale]}
              className="group/dot inline-flex size-11 items-center justify-center rounded-full"
              key={member.id}
              onClick={() => goTo(index)}
              type="button"
            >
              <span
                aria-hidden="true"
                className={cn(
                  "block size-2.5 rounded-full transition-[background-color,scale] duration-300 ease-(--ease-brand)",
                  index === active
                    ? "scale-125 bg-alva-blue"
                    : "bg-alva-stone group-hover/dot:bg-alva-sage"
                )}
              />
            </button>
          ))}
        </div>
        <button
          aria-label={t("teamNext")}
          className={ARROW_CLASS}
          onClick={() => move(1)}
          type="button"
        >
          <Arrow direction="next" />
        </button>
      </div>

      <div className="relative mb-[clamp(1.5rem,3.5vw,2.5rem)]">
        {/*
         * Decorative orbit: a hairline ellipse whose front arc runs under the
         * front card and whose back arc shows between the side cards. It is
         * painted before the stage, so every card covers it.
         */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/2 h-[clamp(3rem,7vw,5rem)] w-[calc(var(--card-w)*1.45)] max-w-full -translate-x-1/2 translate-y-1/2 rounded-[50%] border border-alva-blue/25"
        />

        {/*
         * Stage: one 3D rendering context. Every card sits in the same grid
         * cell, so the stage is as tall as the tallest card and the layout
         * does not jump between members. pan-y keeps vertical page scroll
         * on touch while horizontal drags become swipes.
         */}
        <div
          className={cn(
            "grid touch-pan-y justify-items-center [--ring-squeeze:0.5] [perspective:1400px] [transform-style:preserve-3d] md:[perspective:2200px] xl:[--ring-squeeze:0.35]",
            // Text stays selectable at rest; only an active drag blocks it.
            dragging ? "cursor-grabbing select-none" : "cursor-grab"
          )}
          onClickCapture={onClickCapture}
          // Native image/link drag would steal the pointer from the swipe.
          onDragStart={(event) => event.preventDefault()}
          onLostPointerCapture={(event) => {
            // Touch gives the touched child an implicit capture; moving it
            // to the stage fires lostpointercapture on that child, which
            // bubbles here. Only the stage's own capture loss ends a drag.
            if (event.target === event.currentTarget) endDrag(event, true);
          }}
          onPointerCancel={(event) => endDrag(event, true)}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(event) => endDrag(event, false)}
          ref={stageRef}
          style={{"--ring-r": `calc(var(--card-w) * ${fixed(ringRadius(count))})`} as CSSProperties}
        >
          {members.map((member, index) => {
            const isActive = index === active;
            const name = member.name[locale];
            const {distance, style} = ringPose(index - position - dragSteps, count);

            return (
              <div
                aria-label={t("teamSlide", {current: index + 1, total: count})}
                aria-roledescription="slide"
                // self-start: the shared cell keeps the tallest card's
                // height, but each card keeps its natural height (no
                // stretch, so no empty blue fill) and its top edge sits right
                // under the controls. No transition while dragging, so the
                // ring tracks the pointer 1:1.
                className={cn(
                  "relative w-(--card-w) self-start will-change-transform [grid-area:1/1]",
                  dragging
                    ? "transition-none"
                    : "transition-[transform,opacity,filter] duration-700 ease-(--ease-brand) motion-reduce:transition-none"
                )}
                key={member.id}
                role="group"
                style={style}
              >
                <div
                  aria-hidden={isActive ? undefined : true}
                  inert={!isActive}
                >
                  <ProfileCard
                    layout="ring"
                    locale={locale}
                    member={member}
                    sizes={RING_SIZES}
                    variant={variant}
                  />
                </div>
                {isActive ? null : (
                  // Inert content ignores pointers, so a non-inert overlay
                  // brings a side card to the front. Keyboard users have the
                  // dots, so it stays out of the tab order.
                  <button
                    aria-label={t("teamGoTo", {name})}
                    className={cn(
                      "absolute inset-0 cursor-pointer rounded-xl",
                      distance > 0.8 && "pointer-events-none"
                    )}
                    // Clicks after a drag are swallowed by onClickCapture.
                    onClick={() => goTo(index)}
                    tabIndex={-1}
                    type="button"
                  />
                )}
              </div>
            );
          })}
        </div>
      </div>

      <p aria-live="polite" className="sr-only">
        {`${activeName}. ${t("teamSlide", {current: active + 1, total: count})}`}
      </p>
    </div>
  );
}

function Arrow({direction}: {direction: "previous" | "next"}) {
  return (
    <svg
      aria-hidden="true"
      className="size-5"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.5}
      viewBox="0 0 24 24"
    >
      <path d={direction === "previous" ? "M15 18l-6-6 6-6" : "M9 6l6 6-6 6"} />
    </svg>
  );
}
