"use client";

import { Grain } from "@/components/story/Grain";
import { StoryArt } from "@/components/story/StoryArt";
import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";

// The landing's background (docs/design.md §5): the story's own ripples and grain, in the
// default green ramp, at the top and bottom edges. Provisional look, for JP to review (#62).
export function Backdrop() {
  const reduced = usePrefersReducedMotion();
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-ground"
    >
      <div className="absolute inset-0 opacity-80 [container-type:inline-size]">
        <StoryArt kind="ripples" reduced={reduced} />
      </div>
      <Grain />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,var(--ground)_100%)]" />
    </div>
  );
}
