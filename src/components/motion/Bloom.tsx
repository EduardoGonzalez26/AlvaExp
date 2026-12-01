import type {ReactNode} from "react";
import {cn} from "@/lib/cn";

/** Surface of the section the bloom grows over. */
export type BloomFrom = "blue" | "paper" | "green";

const backdrops: Record<BloomFrom, string> = {
  blue: "bg-alva-blue text-alva-paper",
  paper: "bg-alva-paper text-alva-blue",
  green: "bg-alva-green text-alva-paper"
};

/**
 * Home transition between two sections: expansion from a point. A thread
 * runs down from the outgoing section, crosses the boundary and lands on a
 * point in the incoming one; from that point the incoming section expands
 * as a circle over the previous surface until it takes the whole screen, the
 * way a market grows from a first point of presence.
 *
 * The wrapper wears the outgoing surface (`from`), so while the circle grows
 * the previous section reads as continuing behind it. The thread and the
 * landing point start hidden and are only shown by bloom in
 * @/lib/motion/animations; without motion the section renders as usual.
 */
export function Bloom({children, from}: {children: ReactNode; from: BloomFrom}) {
  const dark = from !== "paper";

  return (
    <div className={cn("bloom relative", backdrops[from])} data-m="bloom">
      <div data-bloom="surface">{children}</div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-20"
      >
        <div className="relative mx-auto w-full max-w-page px-gutter">
          <span
            className={cn(
              "absolute top-[calc(var(--bloom-y)-38svh)] left-gutter h-[38svh] w-px origin-top opacity-0",
              dark ? "bg-alva-paper/70" : "bg-alva-blue/60"
            )}
            data-bloom="thread"
          />
          <span
            className={cn(
              "bloom-point absolute top-(--bloom-y) left-gutter size-3 -translate-1/2 rounded-full opacity-0",
              dark ? "bg-alva-paper" : "bg-alva-green"
            )}
            data-bloom="point"
          />
        </div>
      </div>
    </div>
  );
}
