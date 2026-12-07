"use client";

import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";
import { Universe3D } from "@/components/three/Universe3D";

// The landing's 3D hero (docs/design.md §5): Universe solids around the story preview, behind
// it, spilling out on every side. Nothing without WebGL: the preview stands alone.
export function HeroSolids() {
  const reduced = usePrefersReducedMotion();
  return (
    <Universe3D
      scene="hero"
      reduced={reduced}
      className="absolute -inset-x-[55%] -inset-y-[14%] -z-10"
    />
  );
}
