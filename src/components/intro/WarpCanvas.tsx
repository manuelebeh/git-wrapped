"use client";

import { useEffect, useRef } from "react";
import {
  advanceStar,
  brightness,
  createStars,
  project,
  SPEED,
  type Star,
  trail,
} from "@/lib/design/warp";
import { usePrefersReducedMotion } from "../story/use-prefers-reduced-motion";

const STARS = 520;

// The starfield of the opening sequence (docs/design.md §9). Colours come from the CSS
// variables of the nearest data-chapter. `speed` gets the ms since mount and returns screens
// per second. With reduced motion it draws one still frame.
export function WarpCanvas({
  speed,
  reduced,
}: {
  speed: (elapsed: number) => number;
  reduced: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const speedRef = useRef(speed);
  speedRef.current = speed;

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;
    const style = getComputedStyle(element);
    const palette = ["--white", "--key", "--ramp-5", "--ramp-6"].map((name) =>
      style.getPropertyValue(name).trim(),
    );
    let stars: Star[] = createStars(STARS, palette.length, Math.random);
    let width = 0;
    let height = 0;
    let dpr = 1;

    function resize() {
      if (!element) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = element.clientWidth * dpr;
      height = element.clientHeight * dpr;
      element.width = width;
      element.height = height;
    }

    function draw(seconds: number, speedNow: number) {
      if (!context) return;
      context.globalCompositeOperation = "source-over";
      context.clearRect(0, 0, width, height);
      context.globalCompositeOperation = "lighter";
      context.lineCap = "round";
      const cx = width / 2;
      const cy = height / 2;
      const focal = Math.hypot(cx, cy) * 0.35;
      const tail = trail(speedNow);
      stars = stars.map((star) => {
        const next =
          seconds > 0
            ? advanceStar(star, speedNow, seconds, Math.random, palette.length)
            : star;
        const head = project(next, focal);
        const back = project(next, focal, Math.min(next.z + tail, 1.2));
        context.strokeStyle = palette[next.tint];
        context.globalAlpha = Math.min(brightness(next) * 1.4, 1);
        context.lineWidth = (0.6 + (1 - next.z) * 2.4) * dpr;
        context.beginPath();
        context.moveTo(cx + back.x, cy + back.y);
        context.lineTo(cx + head.x, cy + head.y);
        context.stroke();
        return next;
      });
      context.globalAlpha = 1;
    }

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);

    if (reduced) {
      draw(0, 0);
      return () => observer.disconnect();
    }

    const start = performance.now();
    let last = start;
    let frame = 0;
    function loop(time: number) {
      const seconds = Math.min((time - last) / 1000, 0.05);
      last = time;
      draw(seconds, speedRef.current(time - start));
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [reduced]);

  return (
    <div aria-hidden="true" className="absolute inset-0">
      <canvas ref={canvas} data-lens-layer="stars" className="h-full w-full" />
    </div>
  );
}

const cruise = () => SPEED.cruise;

/** The starfield at its slow cruise, for the loading screen after the intro (docs/design.md §9). */
export function CruiseCanvas() {
  return <WarpCanvas speed={cruise} reduced={usePrefersReducedMotion()} />;
}
