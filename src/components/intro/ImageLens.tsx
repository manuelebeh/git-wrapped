"use client";

import {
  type CSSProperties,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";
import { mountImageLens } from "./edge-lens-pass";

const CANVAS_CLASS =
  "pointer-events-none absolute inset-0 size-full opacity-0 transition-opacity duration-500 data-[ready=true]:opacity-100";

// A still image under the edge lens (docs/design.md §11): the rim of the image stretches like
// in the opening sequence, strongest when the image arrives and while the pointer is on it.
// The real <img> stays in the page, under the canvas: without WebGL it is what is seen.
// A new `src` keeps the same lens (and WebGL context): the canvas fades out and back in once
// the new picture has loaded. The canvas is made by the effect, so each mount has its own and
// can release its context on the way out.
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
  const output = useRef<HTMLCanvasElement | null>(null);
  const reduced = usePrefersReducedMotion();
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const busy = loadedSrc !== src;

  useEffect(() => {
    const frame = host.current;
    const picture = image.current;
    if (!frame || !picture) return;
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = CANVAS_CLASS;
    frame.append(canvas);
    output.current = canvas;
    const stop = mountImageLens(picture, canvas, frame, reduced);
    return () => {
      stop();
      canvas.remove();
      output.current = null;
    };
  }, [reduced]);

  // An image that loaded before hydration fired its load event before React listened.
  useEffect(() => {
    const picture = image.current;
    if (picture?.complete) setLoadedSrc(picture.getAttribute("src"));
  }, []);

  // Before paint: the lens must not keep showing the previous picture over the new one.
  useLayoutEffect(() => {
    if (src) output.current?.removeAttribute("data-ready");
  }, [src]);

  return (
    <div
      ref={host}
      aria-busy={busy || undefined}
      className={`relative overflow-hidden ${className}`}
      style={style}
    >
      {/* biome-ignore lint/performance/noImgElement: generated PNG, also the lens' source */}
      <img
        ref={image}
        src={src}
        alt={alt}
        onLoad={() => setLoadedSrc(src)}
        onError={() => setLoadedSrc(src)}
        className={`absolute inset-0 size-full object-cover transition-opacity duration-300 motion-reduce:transition-none ${
          busy ? "opacity-50" : "opacity-100"
        }`}
      />
    </div>
  );
}
