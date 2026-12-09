"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { mountEdgeLens } from "./edge-lens-pass";

// Covers the opening sequence with the edge lens. Children are the live
// canvases (stars, solids); they stay in the document so they keep drawing,
// and the lens canvas is what is actually seen.
export function EdgeLens({ children }: { children: ReactNode }) {
  const source = useRef<HTMLDivElement>(null);
  const output = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const from = source.current;
    const to = output.current;
    if (!from || !to) return;
    return mountEdgeLens(from, to);
  }, []);

  return (
    <div className="absolute inset-0">
      <div ref={source} aria-hidden="true" className="absolute inset-0">
        {children}
      </div>
      <canvas ref={output} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
