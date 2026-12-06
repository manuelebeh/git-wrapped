"use client";

import { useEffect, useRef } from "react";
import {
  ART_LOOP,
  type ArtKind,
  bandMask,
  fieldIntensity,
  rampTable,
} from "@/lib/design/art";

/** Width of the field in canvas pixels: the browser scales it up, which is the blur. */
const FIELD_WIDTH = 80;
/** The art does not need more than 30 frames a second. */
const FRAME_MS = 1000 / 30;

// Background art (docs/design.md §5), drawn in code in the chapter's ramp. Colours come
// from the CSS variables of the nearest data-chapter, so the art follows the tokens.
export function StoryArt({
  kind,
  reduced,
}: {
  kind: ArtKind;
  /** prefers-reduced-motion: draw once, do not animate. */
  reduced: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const element = canvas.current;
    const context = element?.getContext("2d");
    if (!element || !context) return;

    const style = getComputedStyle(element);
    const table = rampTable(
      style.getPropertyValue("--ground"),
      [1, 2, 3, 4, 5, 6].map((i) => style.getPropertyValue(`--ramp-${i}`)),
    );

    let image: ImageData | null = null;
    let mask: Float32Array = new Float32Array(0);
    function resize() {
      if (!element || !context) return;
      const box = element.getBoundingClientRect();
      if (box.width === 0) return;
      const height = Math.max(
        1,
        Math.round((FIELD_WIDTH * box.height) / box.width),
      );
      element.width = FIELD_WIDTH;
      element.height = height;
      image = context.createImageData(FIELD_WIDTH, height);
      mask = Float32Array.from({ length: height }, (_, y) =>
        bandMask((y + 0.5) / height),
      );
    }

    function draw(time: number) {
      if (!element || !context || !image) return;
      const { width, height, data } = image;
      const aspect = height / width;
      const phase = ((time % ART_LOOP) / ART_LOOP) * Math.PI * 2;
      for (let y = 0; y < height; y++) {
        const v = (y + 0.5) / height;
        const m = mask[y];
        for (let x = 0; x < width; x++) {
          const f =
            m === 0
              ? 0
              : m * fieldIntensity(kind, (x + 0.5) / width, v, aspect, phase);
          const c = Math.round(f * 255) * 3;
          const p = (y * width + x) * 4;
          data[p] = table[c];
          data[p + 1] = table[c + 1];
          data[p + 2] = table[c + 2];
          data[p + 3] = 255;
        }
      }
      context.putImageData(image, 0, 0);
    }

    resize();
    const observer = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    observer.observe(element);

    if (reduced) {
      draw(0);
      return () => observer.disconnect();
    }

    // requestAnimationFrame stops on its own while the tab is hidden.
    let frame = 0;
    let last = 0;
    function loop(time: number) {
      if (time - last >= FRAME_MS) {
        last = time;
        draw(time);
      }
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [kind, reduced]);

  return (
    <div aria-hidden="true" className="absolute inset-0">
      <canvas ref={canvas} className="h-full w-full scale-110 blur-[3cqw]" />
    </div>
  );
}
