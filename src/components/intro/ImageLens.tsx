"use client";

import { type CSSProperties, useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";
import { mountImageLens } from "./edge-lens-pass";

// A still image under the edge lens (docs/design.md §10): the rim of the image stretches like
// in the opening sequence, strongest when the image arrives and while the pointer is on it.
// The real <img> stays in the page, under the canvas: without WebGL it is what is seen.
export function ImageLens({
  src,
  alt,
  className = "",
  style,
}: {
  src: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
}) {
  const host = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);
  const output = useRef<HTMLCanvasElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const frame = host.current;
    const picture = image.current;
    const canvas = output.current;
    if (!frame || !picture || !canvas) return;
    return mountImageLens(picture, canvas, frame, reduced);
  }, [reduced]);

  return (
    <div
      ref={host}
      className={`relative overflow-hidden ${className}`}
      style={style}
    >
      {/* biome-ignore lint/performance/noImgElement: generated PNG, also the lens' source */}
      <img
        ref={image}
        src={src}
        alt={alt}
        className="absolute inset-0 size-full object-cover"
      />
      {/* biome-ignore lint/a11y/noAriaHiddenOnFocusable: a canvas is not focusable, the <img> carries the alt */}
      <canvas
        ref={output}
        aria-hidden="true"
        className="absolute inset-0 size-full opacity-0 transition-opacity duration-500 data-[ready=true]:opacity-100"
      />
    </div>
  );
}
