"use client";

import { useRef, useState } from "react";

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
  const [playing, setPlaying] = useState(false);

  const toggle = () => {
    const el = ref.current;
    if (!el) return;
    if (el.paused || el.ended) void el.play().catch(() => setPlaying(false));
    else el.pause();
  };

  return (
    <figure className="w-full">
      {/* The button sits outside the overflow-hidden frame so its focus ring
          is not clipped. */}
      {/* `group` lives on the wrapper so the hover/focus of the button can
          style its sibling frame. `hover:` only applies on (hover: hover). */}
      <div className="group relative">
        <div
          className={`aspect-video w-full overflow-hidden rounded-2xl bg-black ring-1 ring-alva-paper/0 motion-safe:transition-[box-shadow] motion-safe:duration-200 ${playing ? "" : "group-hover:ring-alva-paper/40 group-has-focus-visible:ring-alva-paper/40"}`}
        >
          <video
            ref={ref}
            aria-label={video.title}
            className={`size-full object-cover motion-safe:transition-[scale] motion-safe:duration-700 motion-safe:ease-(--ease-brand) ${playing ? "" : "motion-safe:group-hover:scale-[1.03] motion-safe:group-has-focus-visible:scale-[1.03]"}`}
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
