"use client";

import {useEffect, useRef} from "react";
import {cn} from "@/lib/cn";

/**
 * Home 05 network backdrop: points that drift and link to their neighbours in
 * a continuous loop, filling the whole section behind its content. Purely
 * decorative (aria-hidden, no pointer events).
 *
 * Runs only while visible and the tab is active; with reduced motion it
 * paints a single static frame.
 */

type Node = {x: number; y: number; vx: number; vy: number; r: number};

/** Area per point, in CSS px². Lower means a denser network. */
const DENSITY = 5200;
/** Link distance, in CSS px. */
const REACH = 130;
/** Drift speed, in CSS px per second. */
const SPEED = 14;
/** Kept low so the copy on top stays readable. */
const LINK_ALPHA = 0.32;
const NODE_ALPHA = 0.5;

export function NetworkStrip({className}: {className?: string}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    if (!canvas || !ctx) {
      return;
    }

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const styles = getComputedStyle(canvas);
    const blue = styles.getPropertyValue("--color-alva-blue").trim() || "#0a3161";
    const green = styles.getPropertyValue("--color-alva-green").trim() || "#006847";

    let width = 0;
    let height = 0;
    let nodes: Node[] = [];
    let paint: CanvasGradient | string = blue;
    let frame = 0;
    let last = 0;
    let inView = false;

    const seed = () => {
      const count = Math.max(24, Math.min(260, Math.round((width * height) / DENSITY)));

      nodes = Array.from({length: count}, () => {
        const angle = Math.random() * Math.PI * 2;
        const speed = SPEED * (0.4 + Math.random() * 0.6);

        return {
          x: Math.random() * width,
          y: Math.random() * height,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          r: 1.5 + Math.random() * 1.8
        };
      });
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = paint;
      ctx.fillStyle = paint;
      ctx.lineWidth = 1;

      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i]!;

        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j]!;
          const dx = a.x - b.x;
          const dy = a.y - b.y;

          if (dx > REACH || dx < -REACH || dy > REACH || dy < -REACH) {
            continue;
          }

          const distance = Math.hypot(dx, dy);

          if (distance < REACH) {
            ctx.globalAlpha = (1 - distance / REACH) * LINK_ALPHA;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      ctx.globalAlpha = NODE_ALPHA;

      for (const node of nodes) {
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.globalAlpha = 1;
    };

    const resize = () => {
      // Layout size, not getBoundingClientRect: the home box scroll tilts the
      // section in 3D, and the projected size would stretch the bitmap.
      const nextWidth = canvas.clientWidth;
      const nextHeight = canvas.clientHeight;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const changed = Math.abs(nextWidth - width) > 1 || Math.abs(nextHeight - height) > 1;

      width = nextWidth;
      height = nextHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Diagonal blue-to-green, like the brand gradient surfaces.
      const gradient = ctx.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, blue);
      gradient.addColorStop(1, green);
      paint = gradient;

      if (changed || !nodes.length) {
        seed();
      }

      draw();
    };

    const step = (time: number) => {
      const dt = Math.min((time - (last || time)) / 1000, 0.05);
      last = time;

      for (const node of nodes) {
        node.x += node.vx * dt;
        node.y += node.vy * dt;

        // Bounce at the edges so the field never empties.
        if (node.x < 0 || node.x > width) {
          node.vx *= -1;
          node.x = Math.max(0, Math.min(width, node.x));
        }

        if (node.y < 0 || node.y > height) {
          node.vy *= -1;
          node.y = Math.max(0, Math.min(height, node.y));
        }
      }

      draw();
      frame = requestAnimationFrame(step);
    };

    const sync = () => {
      const run = inView && !reduce.matches && !document.hidden;

      if (run && !frame) {
        last = 0;
        frame = requestAnimationFrame(step);
      } else if (!run && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };

    const resizer = new ResizeObserver(resize);
    const viewer = new IntersectionObserver(([entry]) => {
      inView = Boolean(entry?.isIntersecting);
      sync();
    });

    resizer.observe(canvas);
    viewer.observe(canvas);
    reduce.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);

    return () => {
      cancelAnimationFrame(frame);
      resizer.disconnect();
      viewer.disconnect();
      reduce.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <canvas
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0 -z-10 block size-full", className)}
      ref={canvasRef}
    />
  );
}
