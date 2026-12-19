"use client";

import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";
import { Universe3D } from "@/components/three/Universe3D";
import { HeroPlaceholder } from "./HeroPlaceholder";

// The landing's 3D hero (docs/design.md §5): Universe solids framing the centered hero,
// spilling softly to the edges. Nothing without WebGL.
export function HeroSolids() {
  const reduced = usePrefersReducedMotion();
  return (
    <Universe3D
      scene="hero"
      reduced={reduced}
      defer
      placeholder={<HeroPlaceholder />}
      className="absolute inset-0 -z-10"
    />
  );
}
