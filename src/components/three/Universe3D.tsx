"use client";

import dynamic from "next/dynamic";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { whenSettled } from "@/lib/browser/idle";
import type { SceneName } from "./scenes";

// The 3D solids (docs/design.md §5) in a box of the page. three.js loads only in the browser,
// in its own chunk. Without WebGL the fallback shows instead (the CSS solids or the SVG).
// The canvas stops when paused, off screen or in a hidden tab. Decorative.

// How long the placeholder takes to fade once the canvas is up, in ms.
const PLACEHOLDER_FADE = 700;

const SceneCanvas = dynamic(() => import("./SceneCanvas"), { ssr: false });

let webgl: boolean | null = null;
function hasWebGL(): boolean {
  if (webgl === null) {
    try {
      const canvas = document.createElement("canvas");
      webgl = Boolean(
        canvas.getContext("webgl2") ?? canvas.getContext("webgl"),
      );
    } catch {
      webgl = false;
    }
  }
  return webgl;
}

export function Universe3D({
  scene,
  paused = false,
  reduced = false,
  className = "",
  fallback = null,
  excited = false,
  snapshot = false,
  defer = false,
  placeholder = null,
}: {
  /** Wait for the page to settle (loaded, then idle) before loading three.js. */
  defer?: boolean;
  /** Shown until the canvas is up, then faded out: fills the wait that `defer` creates. */
  placeholder?: ReactNode;
  scene: SceneName;
  excited?: boolean;
  paused?: boolean;
  reduced?: boolean;
  className?: string;
  fallback?: ReactNode;
  /** The intro copies this canvas into the edge lens. */
  snapshot?: boolean;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [onScreen, setOnScreen] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [ready, setReady] = useState(false);
  const [placeholderGone, setPlaceholderGone] = useState(false);

  // The placeholder fades for as long as the CSS says, then leaves the DOM.
  useEffect(() => {
    if (!ready) return;
    const timer = window.setTimeout(
      () => setPlaceholderGone(true),
      reduced ? 0 : PLACEHOLDER_FADE,
    );
    return () => window.clearTimeout(timer);
  }, [ready, reduced]);

  // With `defer`, three.js (~1 MB) waits for the page to settle: on a landing, the text
  // and the form come first.
  useEffect(() => {
    if (!defer) {
      setSupported(hasWebGL());
      return;
    }
    return whenSettled(() => setSupported(hasWebGL()));
  }, [defer]);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) =>
      setOnScreen(entry.isIntersecting),
    );
    observer.observe(element);
    const onVisibility = () => setHidden(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div
      ref={root}
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
    >
      {placeholder && supported !== false && !placeholderGone ? (
        <div
          className={`absolute inset-0 transition-opacity ease-out motion-reduce:transition-none ${ready ? "opacity-0" : "opacity-100"}`}
          style={{ transitionDuration: `${PLACEHOLDER_FADE}ms` }}
        >
          {placeholder}
        </div>
      ) : null}
      {supported === false ? fallback : null}
      {supported ? (
        <SceneCanvas
          scene={scene}
          playing={!paused && onScreen && !hidden}
          reduced={reduced}
          excited={excited}
          snapshot={snapshot}
          onReady={() => setReady(true)}
        />
      ) : null}
    </div>
  );
}
