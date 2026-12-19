import type { SkyLook } from "@/components/backdrop/CopilotSky";
import type { UniverseVariant } from "@/components/story/UniverseField";
import type { StoryScene } from "./scenes";

// The look of each slide (docs/design.md §5): its sky, the sky's hue, and its 3D composition.
// Consecutive slides change sky or hue, so the story never sits on one background.

export interface SlideLook extends SkyLook {
  scene?: StoryScene;
}

/** Where the planet sky's horizon starts in the story, in % of the frame's height: low enough
 *  that its bright line stays under the last line of text (it read as a strikethrough at 60). */
export const STORY_HORIZON = 72;

const DEFAULT_LOOK: SlideLook = { sky: "aurora", hue: "violet" };

const LOOKS: Record<string, SlideLook> = {
  intro: { sky: "spotlight", hue: "violet", scene: "ring" },
  total: { sky: "planet", hue: "blue", scene: "discs" },
  breakdown: { sky: "arcs", hue: "violet", scene: "corners" },
  heatmap: { sky: "spotlight", hue: "teal", scene: "grid" },
  rhythm: { sky: "nebula", hue: "magenta", scene: "cornersPink" },
  time: { sky: "planet", hue: "teal", scene: "cornersWarm" },
  languages: { sky: "aurora", hue: "ember", scene: "cluster" },
  repositories: { sky: "arcs", hue: "magenta", scene: "repo" },
  obsession: { sky: "nebula", hue: "ember", scene: "star" },
  kinds: { sky: "planet", hue: "violet", scene: "mix" },
  origin: { sky: "arcs", hue: "blue", scene: "egg" },
  trophies: { sky: "nebula", hue: "violet", scene: "podium" },
  persona: { sky: "planet", hue: "magenta" },
  summary: { sky: "aurora", hue: "blue", scene: "corners" },
  quiet: { sky: "spotlight", hue: "blue", scene: "lone" },
};

export function slideLook(id: string): SlideLook {
  return LOOKS[id] ?? DEFAULT_LOOK;
}

// The CSS solids, without WebGL.
export const SLIDE_FALLBACK: Record<StoryScene, UniverseVariant> = {
  ring: "discs",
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
  corners: "stack",
  cornersWarm: "arc",
  cornersPink: "discs",
  lone: "discs",
};
