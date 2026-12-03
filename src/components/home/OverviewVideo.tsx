"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { HomeContent } from "@/content/types";

const VIDEO_SRC = "/video/alva-explainer-1080p.mp4";
const POSTER_SRC = "/video/alva-explainer-poster.webp";

type Props = {
  video: HomeContent["hero"]["video"];
};

/**
 * Tertiary hero action: opens the 58-second overview in a native modal
 * <dialog>. Nothing is downloaded until the dialog opens (`preload="none"`,
 * the <video> only mounts when open), there is no autoplay, and closing
 * pauses and rewinds. Focus is trapped by the dialog and returns to the
 * trigger. `alva:dialog` lets Lenis stop while it is open.
 */
export function OverviewVideo({ video }: Props) {
  const [open, setOpen] = useState(false);
  const opened = useRef(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      opened.current = true;
      if (!dialog.open) dialog.showModal();
      document.documentElement.setAttribute("data-dialog-open", "");
      window.dispatchEvent(new CustomEvent("alva:dialog", { detail: { open: true } }));
    } else {
      if (dialog.open) dialog.close();
      document.documentElement.removeAttribute("data-dialog-open");
      window.dispatchEvent(new CustomEvent("alva:dialog", { detail: { open: false } }));
      if (opened.current) triggerRef.current?.focus({ preventScroll: true });
    }
  }, [open]);

  useEffect(
    () => () => {
      document.documentElement.removeAttribute("data-dialog-open");
      window.dispatchEvent(new CustomEvent("alva:dialog", { detail: { open: false } }));
    },
    [],
  );

  function close() {
    const player = videoRef.current;
    if (player) {
      player.pause();
      player.currentTime = 0;
    }
    setOpen(false);
  }

  return (
    <>
      <button
        className="group inline-flex min-h-11 items-center gap-3 text-left text-ui text-alva-stone transition-colors duration-150 hover:text-alva-paper focus-visible:text-alva-paper"
        onClick={() => setOpen(true)}
        ref={triggerRef}
        type="button"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-full border border-alva-stone/60 transition-colors duration-150 group-hover:border-alva-paper group-hover:bg-alva-paper group-hover:text-alva-blue group-focus-visible:border-alva-paper group-focus-visible:bg-alva-paper group-focus-visible:text-alva-blue">
          <PlayIcon />
        </span>
        <span className="underline decoration-alva-stone/50 underline-offset-4 group-hover:decoration-alva-paper">
          {video.label}
        </span>
        <span className="font-mono text-eyebrow uppercase whitespace-nowrap">
          {video.duration}
        </span>
        {video.languageNote ? (
          <span className="rounded-full border border-alva-stone/50 px-2 py-0.5 font-mono text-[0.6875rem] leading-none uppercase">
            EN
          </span>
        ) : null}
      </button>

      <dialog
        aria-labelledby={titleId}
        className="overview-dialog"
        data-lenis-prevent
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClick={(event) => {
          // A click on the backdrop (outside the panel) closes the dialog.
          if (event.target === event.currentTarget) close();
        }}
        ref={dialogRef}
      >
        <div className="p-4 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h2 className="text-title" id={titleId}>
                {video.title}
              </h2>
              <p className="mt-1 font-mono text-eyebrow text-alva-green uppercase">
                {video.duration}
              </p>
            </div>
            <button
              aria-label={video.close}
              className="-m-2 inline-flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-200 hover:bg-alva-green hover:text-alva-paper"
              onClick={close}
              type="button"
            >
              <svg aria-hidden="true" className="size-4" fill="none" viewBox="0 0 16 16">
                <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.5" />
              </svg>
            </button>
          </div>

          <div className="mt-4 aspect-video overflow-hidden rounded-lg bg-black">
            {open ? (
              <video
                aria-label={video.title}
                className="size-full object-cover"
                controls
                playsInline
                poster={POSTER_SRC}
                preload="none"
                ref={videoRef}
              >
                <source src={VIDEO_SRC} type="video/mp4" />
              </video>
            ) : null}
          </div>

          <p className="mt-4 max-w-[70ch] text-ui-sm text-pretty">
            {video.description}
          </p>
          {video.languageNote ? (
            <p className="mt-2 font-mono text-eyebrow text-alva-blue/70 uppercase">
              {video.languageNote}
            </p>
          ) : null}
        </div>
      </dialog>
    </>
  );
}

function PlayIcon() {
  return (
    <svg aria-hidden="true" className="size-4 translate-x-px" fill="currentColor" viewBox="0 0 16 16">
      <path d="M5 3.4a.8.8 0 0 1 1.2-.7l7 4.6a.8.8 0 0 1 0 1.4l-7 4.6A.8.8 0 0 1 5 12.6z" />
    </svg>
  );
}
