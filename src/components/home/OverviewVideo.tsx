"use client";

import { useEffect, useRef, useState } from "react";

import type { HomeContent } from "@/content/types";

const VIDEO_SRC = "/video/alva-explainer-1080p.mp4";
const POSTER_SRC = "/video/alva-explainer-poster.webp";

type Props = {
  video: HomeContent["hero"]["video"];
};

/**
 * The 58-second overview, inline in the hero. No autoplay and
 * `preload="none"`: only the poster loads until the user presses play,
 * so the video does not compete with the LCP. Native controls are hidden;
 * a single full-area button toggles play/pause (mouse and keyboard).
 */
export function OverviewVideo({ video }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    const onChange = () =>
      setExpanded(document.fullscreenElement === frameRef.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused || el.ended) void el.play().catch(() => setPlaying(false));
    else el.pause();
  };

  const fallbackFullscreen = () => {
    const el = ref.current as
      | (HTMLVideoElement & { webkitEnterFullscreen?: () => void })
      | null;
    el?.webkitEnterFullscreen?.();
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) {
      void document.exitFullscreen();
      return;
    }
    const frame = frameRef.current;
    if (frame?.requestFullscreen) {
      void frame.requestFullscreen().catch(fallbackFullscreen);
    } else {
      fallbackFullscreen();
    }
  };

  return (
    <figure className="w-full">
      {/* The button sits outside the overflow-hidden frame so its focus ring
          is not clipped. */}
      {/* `group` lives on the wrapper so the hover/focus of the button can
          style its sibling frame. `hover:` only applies on (hover: hover). */}
      <div
        ref={frameRef}
        className={`group relative ${expanded ? "flex items-center justify-center bg-black" : ""}`}
      >
        <div
          className={`w-full bg-black ${
            expanded
              ? "size-full"
              : `aspect-video overflow-hidden rounded-2xl ring-1 ring-alva-paper/0 motion-safe:transition-[box-shadow] motion-safe:duration-200 ${playing ? "" : "group-hover:ring-alva-paper/40 group-has-focus-visible:ring-alva-paper/40"}`
          }`}
        >
          <video
            ref={ref}
            aria-label={video.title}
            className={`size-full motion-safe:transition-[scale] motion-safe:duration-700 motion-safe:ease-(--ease-brand) ${expanded ? "object-contain" : "object-cover"} ${playing || expanded ? "" : "motion-safe:group-hover:scale-[1.03] motion-safe:group-has-focus-visible:scale-[1.03]"}`}
            onEnded={() => setPlaying(false)}
            onPause={() => setPlaying(false)}
            onPlay={() => setPlaying(true)}
            playsInline
            poster={POSTER_SRC}
            preload="none"
          >
            <source src={VIDEO_SRC} type="video/mp4" />
          </video>
        </div>
        <button
          aria-label={playing ? video.pause : video.play}
          className="absolute inset-0 flex cursor-pointer items-center justify-center rounded-2xl"
          onClick={toggle}
          type="button"
        >
          <span
            aria-hidden="true"
            className={`flex size-16 items-center justify-center rounded-full bg-alva-paper/90 text-alva-blue group-hover:bg-alva-paper group-has-focus-visible:bg-alva-paper motion-safe:transition-[opacity,background-color,scale] motion-safe:duration-200 motion-safe:ease-(--ease-brand) ${
              playing
                ? "opacity-0 group-hover:opacity-100 group-has-focus-visible:opacity-100"
                : "opacity-100 motion-safe:group-hover:scale-[1.08] motion-safe:group-has-focus-visible:scale-[1.08]"
            }`}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </span>
        </button>
        <button
          aria-label={expanded ? video.collapse : video.expand}
          className="absolute right-3 bottom-3 z-10 flex size-9 cursor-pointer items-center justify-center rounded-lg bg-alva-blue/80 text-alva-paper backdrop-blur-sm motion-safe:transition-[background-color,scale] motion-safe:duration-200 motion-safe:ease-(--ease-brand) hover:bg-alva-blue motion-safe:hover:scale-105"
          onClick={toggleFullscreen}
          type="button"
        >
          {expanded ? <CollapseIcon /> : <ExpandIcon />}
        </button>
      </div>
      {video.languageNote ? (
        <figcaption className="mt-3 font-mono text-eyebrow text-alva-stone uppercase">
          {video.languageNote}
        </figcaption>
      ) : null}
    </figure>
  );
}

function PlayIcon() {
  return (
    <svg className="ml-1 size-6" fill="currentColor" viewBox="0 0 16 16">
      <path d="M5 3.4a.8.8 0 0 1 1.2-.7l7 4.6a.8.8 0 0 1 0 1.4l-7 4.6A.8.8 0 0 1 5 12.6z" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg className="size-6" fill="currentColor" viewBox="0 0 16 16">
      <rect height="10" rx="0.8" width="3.2" x="3.6" y="3" />
      <rect height="10" rx="0.8" width="3.2" x="9.2" y="3" />
    </svg>
  );
}

function ExpandIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 16 16"
    >
      <path d="M6 2H2v4M10 2h4v4M6 14H2v-4M10 14h4v-4" />
    </svg>
  );
}

function CollapseIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 16 16"
    >
      <path d="M2 6h4V2M14 6h-4V2M2 10h4v4M14 10h-4v4" />
    </svg>
  );
}
