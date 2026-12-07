import type { UniverseVariant } from "@/components/story/UniverseField";
import type { StoryScene } from "./scenes";

// The 3D composition of each slide (design §5): solids at the top and bottom, the middle clear.
export const SLIDE_SCENES: Partial<Record<string, StoryScene>> = {
  intro: "stack",
  total: "discs",
  breakdown: "arch",
  commits: "tower",
  pulls: "merge",
  heatmap: "grid",
  streak: "chain",
  rhythm: "orbit",
  time: "sun",
  languages: "cluster",
  repositories: "repo",
  obsession: "star",
  kinds: "mix",
  origin: "egg",
  trophies: "podium",
  quiet: "lone",
};

// The CSS solids, without WebGL.
export const SLIDE_FALLBACK: Record<StoryScene, UniverseVariant> = {
  stack: "stack",
  discs: "discs",
  arch: "arc",
  tower: "stack",
  merge: "arc",
  grid: "discs",
  chain: "arc",
  orbit: "discs",
  sun: "arc",
  cluster: "stack",
  repo: "stack",
  star: "discs",
  mix: "arc",
  egg: "discs",
  podium: "stack",
  lone: "discs",
};
