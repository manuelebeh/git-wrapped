"use client";

import { useSplashDone } from "@/components/brand/splash-state";
import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";
import { Universe3D } from "@/components/three/Universe3D";

// The landing's 3D hero (docs/design.md §5): Universe solids framing the centered hero,
// spilling softly to the edges. Nothing without WebGL.
export function HeroSolids() {
  const reduced = usePrefersReducedMotion();
  // The solids play their entrance once the logo has reached the header (§12).
  if (!useSplashDone()) return null;
  return (
    <div data-after-logo="" className="absolute inset-0 -z-10">
      <Universe3D
        scene="hero"
        reduced={reduced}
        defer
        className="absolute inset-0"
      />
    </div>
  );
}
