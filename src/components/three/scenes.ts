// The 3D compositions (docs/design.md §5): glossy solids in the language of the GitHub
// Universe posters — stacked extrusions, half-pipes, arches, orbs, four-point stars, glass
// cubes — with fine white wires. Pure data, rendered by SceneCanvas.tsx.
//
// Coordinates: x and y run from -1 to 1 across the canvas (its half width / half height), so
// the same scene fits the 9:16 story frame and a wide hero. In story scenes the middle band
// (|y| < 0.3) stays clear for the type (design §1). `size` is in units of a quarter of the
// canvas's shorter story-width, so shapes keep their proportions whatever the canvas.

/** Bottom-to-top colour stops, baked into each solid as a vertical gradient. */
export const PALETTES = {
  magenta: ["#2a0a4a", "#7a2dff", "#ff4d9a", "#ffd1e8"],
  sunset: ["#5a0f3a", "#ff3d6e", "#ff7a3d", "#ffc36b"],
  ocean: ["#0b1a5c", "#2f6bff", "#3ee0ff", "#c8f6ff"],
  lime: ["#063a2a", "#1f9a55", "#5fed83", "#e2ff8a"],
  violet: ["#160b4a", "#4b2bd9", "#8a6bff", "#d9ccff"],
  chrome: ["#2a2f5a", "#8d95d6", "#e9ecff", "#ffffff"],
  aurora: ["#1b3bd9", "#2f6bff", "#3ddc97", "#c4ff6b"],
  candy: ["#3d6bff", "#b44dff", "#ff4d9a", "#ffb3d9"],
  ember: ["#3a0a1e", "#d6224f", "#ff7a3d", "#ffe08a"],
} as const;

export type Palette = keyof typeof PALETTES;

export type ShapeKind =
  | "pill" // extruded stadium, lying flat (a layer of a stack)
  | "stack" // several pills or discs stacked up
  | "disc" // thick rounded coin
  | "ring" // torus
  | "star" // four-point star, extruded and bevelled
  | "halfpipe" // half of a thick ring, standing (an arch)
  | "quarter" // quarter disc, extruded (the "odd hero" fan)
  | "lens" // two arcs meeting in points, extruded (a petal)
  | "orb" // sphere
  | "cube" // rounded cube
  | "capsule"; // pill-shaped rod

export interface SceneItem {
  kind: ShapeKind;
  /** x, y in -1..1 of the canvas; z in story-width units (toward the viewer is positive). */
  at: [number, number, number?];
  size: number;
  palette: Palette;
  /** Euler angles in turns (1 = 360°). */
  turn?: [number, number, number];
  /** Frosted glass instead of glossy paint. */
  glass?: boolean;
  /** For stacks: how many layers, and whether they are discs (round) or pills. */
  layers?: number;
  round?: boolean;
  /** Slow spin around its own vertical axis, in turns per 10 s. */
  spin?: number;
}

export interface SceneWire {
  /** Points in canvas coordinates (-1..1). */
  points: [number, number][];
  /** Draw a node at each end. */
  nodes?: boolean;
}

export interface Scene {
  items: SceneItem[];
  wires?: SceneWire[];
}

const STORY = {
  // Activity
  stack: {
    items: [
      {
        kind: "stack",
        at: [0.42, 0.66],
        size: 1.1,
        palette: "magenta",
        layers: 4,
        turn: [0.06, 0.1, 0],
        spin: 0.4,
      },
      { kind: "orb", at: [-0.62, 0.78], size: 0.42, palette: "lime" },
      {
        kind: "halfpipe",
        at: [-0.45, -0.7],
        size: 1.15,
        palette: "ocean",
        turn: [0.02, 0.18, 0],
      },
      {
        kind: "star",
        at: [0.62, -0.62],
        size: 0.48,
        palette: "chrome",
        spin: 1,
      },
    ],
    wires: [
      {
        points: [
          [-0.95, 0.56],
          [-0.2, 0.6],
          [0.1, 0.9],
        ],
        nodes: true,
      },
    ],
  },
  discs: {
    items: [
      {
        kind: "disc",
        at: [-0.48, 0.7],
        size: 1.05,
        palette: "violet",
        turn: [0.18, 0.06, 0],
      },
      {
        kind: "disc",
        at: [-0.24, 0.6, 0.6],
        size: 0.7,
        palette: "candy",
        turn: [0.2, -0.08, 0],
      },
      { kind: "orb", at: [0.6, 0.8], size: 0.36, palette: "sunset" },
      {
        kind: "ring",
        at: [0.46, -0.66],
        size: 1,
        palette: "aurora",
        turn: [0.1, 0, 0.05],
        spin: 0.5,
      },
      {
        kind: "cube",
        at: [-0.58, -0.72],
        size: 0.48,
        palette: "ocean",
        glass: true,
        turn: [0.08, 0.12, 0],
        spin: 0.6,
      },
    ],
    wires: [
      {
        points: [
          [0.95, 0.56],
          [0.3, 0.6],
          [0.2, 0.95],
        ],
        nodes: true,
      },
    ],
  },
  arch: {
    items: [
      {
        kind: "halfpipe",
        at: [0.38, 0.62],
        size: 1.2,
        palette: "sunset",
        turn: [0, -0.12, 0],
      },
      {
        kind: "quarter",
        at: [-0.5, 0.7],
        size: 0.9,
        palette: "violet",
        turn: [0, 0.08, 0],
      },
      {
        kind: "lens",
        at: [-0.42, -0.66],
        size: 0.95,
        palette: "lime",
        turn: [0, 0.1, 0.12],
        spin: 0.3,
      },
      {
        kind: "orb",
        at: [0.58, -0.74],
        size: 0.4,
        palette: "chrome",
        glass: true,
      },
    ],
    wires: [
      {
        points: [
          [-0.95, -0.9],
          [0.1, -0.95],
          [0.95, -0.86],
        ],
        nodes: true,
      },
    ],
  },
  tower: {
    items: [
      {
        kind: "cube",
        at: [0.5, 0.48],
        size: 0.5,
        palette: "violet",
        turn: [0.06, 0.12, 0],
      },
      {
        kind: "cube",
        at: [0.5, 0.72],
        size: 0.5,
        palette: "candy",
        turn: [0.06, 0.04, 0],
      },
      {
        kind: "cube",
        at: [0.5, 0.96],
        size: 0.5,
        palette: "magenta",
        turn: [0.06, 0.18, 0],
      },
      {
        kind: "cube",
        at: [-0.55, 0.75],
        size: 0.62,
        palette: "ocean",
        glass: true,
        turn: [0.1, 0.1, 0.05],
        spin: 0.5,
      },
      {
        kind: "stack",
        at: [-0.38, -0.7],
        size: 1,
        palette: "lime",
        layers: 3,
        round: true,
        turn: [0.08, 0, 0],
      },
      {
        kind: "star",
        at: [0.6, -0.66],
        size: 0.42,
        palette: "sunset",
        spin: 1,
      },
    ],
  },
  merge: {
    items: [
      {
        kind: "halfpipe",
        at: [-0.42, 0.66],
        size: 1,
        palette: "ocean",
        turn: [0, 0.2, 0.25],
      },
      {
        kind: "halfpipe",
        at: [0.42, 0.66],
        size: 1,
        palette: "magenta",
        turn: [0, -0.2, -0.25],
      },
      { kind: "orb", at: [0, 0.86], size: 0.32, palette: "lime" },
      {
        kind: "capsule",
        at: [-0.5, -0.7],
        size: 0.9,
        palette: "aurora",
        turn: [0, 0, 0.18],
      },
      {
        kind: "disc",
        at: [0.52, -0.7],
        size: 0.75,
        palette: "candy",
        turn: [0.2, 0.1, 0],
      },
    ],
    wires: [
      {
        points: [
          [-0.9, 0.56],
          [0, 0.68],
        ],
        nodes: true,
      },
      {
        points: [
          [0.9, 0.56],
          [0, 0.68],
        ],
      },
    ],
  },
  grid: {
    items: [-0.75, -0.38, 0, 0.38, 0.75].map((x, i) => ({
      kind: "cube" as const,
      at: [x, -0.82 + (i % 2) * 0.05] as [number, number],
      size: 0.32,
      palette: (["lime", "aurora", "ocean", "violet", "candy"] as const)[i],
      turn: [0.08, 0.12, 0] as [number, number, number],
    })),
    wires: [
      {
        points: [
          [-0.95, 0.85],
          [0.95, 0.75],
        ],
        nodes: true,
      },
    ],
  },
  // Rhythm
  chain: {
    items: [
      {
        kind: "capsule",
        at: [-0.55, 0.72],
        size: 0.75,
        palette: "ocean",
        turn: [0, 0, 0.12],
      },
      {
        kind: "capsule",
        at: [0, 0.82],
        size: 0.75,
        palette: "aurora",
        turn: [0, 0, -0.1],
      },
      {
        kind: "capsule",
        at: [0.55, 0.7],
        size: 0.75,
        palette: "lime",
        turn: [0, 0, 0.14],
      },
      {
        kind: "ring",
        at: [-0.5, -0.68],
        size: 0.85,
        palette: "violet",
        turn: [0.1, 0, 0],
        spin: 0.6,
      },
      {
        kind: "orb",
        at: [0.52, -0.74],
        size: 0.5,
        palette: "ocean",
        glass: true,
      },
    ],
  },
  orbit: {
    items: [
      {
        kind: "ring",
        at: [0.3, 0.68],
        size: 1.25,
        palette: "ocean",
        turn: [0.1, 0.04, 0.08],
        spin: 0.3,
      },
      { kind: "orb", at: [0.3, 0.68], size: 0.48, palette: "violet" },
      { kind: "orb", at: [-0.6, 0.85], size: 0.24, palette: "lime" },
      {
        kind: "quarter",
        at: [-0.42, -0.7],
        size: 0.95,
        palette: "aurora",
        turn: [0, 0.1, 0.5],
      },
      {
        kind: "star",
        at: [0.56, -0.72],
        size: 0.4,
        palette: "chrome",
        spin: 1,
      },
    ],
  },
  sun: {
    items: [
      { kind: "orb", at: [0, 0.72], size: 0.75, palette: "sunset" },
      {
        kind: "halfpipe",
        at: [0, 0.8, -0.6],
        size: 1.25,
        palette: "violet",
        turn: [0, 0, 0],
      },
      {
        kind: "lens",
        at: [-0.55, -0.7],
        size: 0.8,
        palette: "ocean",
        turn: [0, 0.1, -0.15],
      },
      {
        kind: "lens",
        at: [0.55, -0.7],
        size: 0.8,
        palette: "aurora",
        turn: [0, -0.1, 0.15],
      },
    ],
    wires: [
      {
        points: [
          [-0.95, 0.52],
          [0.95, 0.52],
        ],
      },
    ],
  },
  // Code
  cluster: {
    items: [
      { kind: "orb", at: [-0.55, 0.7], size: 0.5, palette: "sunset" },
      {
        kind: "cube",
        at: [-0.12, 0.82],
        size: 0.42,
        palette: "ocean",
        turn: [0.08, 0.14, 0],
        spin: 0.5,
      },
      { kind: "star", at: [0.3, 0.66], size: 0.46, palette: "lime", spin: 1 },
      {
        kind: "disc",
        at: [0.66, 0.84],
        size: 0.5,
        palette: "candy",
        turn: [0.2, 0, 0],
      },
      {
        kind: "stack",
        at: [0.42, -0.72],
        size: 0.95,
        palette: "ember",
        layers: 4,
        turn: [0.06, 0.1, 0],
        spin: 0.4,
      },
      {
        kind: "quarter",
        at: [-0.5, -0.7],
        size: 0.85,
        palette: "violet",
        turn: [0, 0.1, 0],
      },
    ],
  },
  repo: {
    items: [
      {
        kind: "stack",
        at: [-0.42, 0.78],
        size: 0.95,
        palette: "ember",
        layers: 5,
        turn: [0.06, 0.1, 0],
        spin: 0.4,
      },
      {
        kind: "orb",
        at: [0.55, 0.82],
        size: 0.4,
        palette: "ocean",
        glass: true,
      },
      {
        kind: "halfpipe",
        at: [0.45, -0.68],
        size: 1.1,
        palette: "magenta",
        turn: [0, -0.16, 0],
      },
      {
        kind: "cube",
        at: [-0.55, -0.72],
        size: 0.44,
        palette: "lime",
        turn: [0.08, 0.1, 0],
      },
    ],
    wires: [
      {
        points: [
          [0.95, 0.56],
          [0.1, 0.6],
          [-0.1, 0.95],
        ],
        nodes: true,
      },
    ],
  },
  star: {
    items: [
      {
        kind: "star",
        at: [0.3, 0.68],
        size: 1.05,
        palette: "candy",
        spin: 0.6,
        turn: [0.04, 0, 0],
      },
      { kind: "orb", at: [-0.55, 0.8], size: 0.34, palette: "lime" },
      {
        kind: "ring",
        at: [-0.42, -0.7],
        size: 0.9,
        palette: "sunset",
        turn: [0.1, 0, 0.1],
        spin: 0.4,
      },
      {
        kind: "star",
        at: [0.6, -0.72],
        size: 0.42,
        palette: "chrome",
        spin: 1,
      },
    ],
  },
  mix: {
    items: [
      {
        kind: "lens",
        at: [-0.5, 0.72],
        size: 0.85,
        palette: "aurora",
        turn: [0, 0.1, 0.2],
      },
      {
        kind: "halfpipe",
        at: [0.42, 0.66],
        size: 0.9,
        palette: "violet",
        turn: [0, -0.15, 0],
      },
      {
        kind: "capsule",
        at: [-0.48, -0.7],
        size: 0.8,
        palette: "sunset",
        turn: [0, 0, 0.2],
      },
      {
        kind: "cube",
        at: [0.5, -0.7],
        size: 0.5,
        palette: "candy",
        glass: true,
        turn: [0.1, 0.1, 0],
        spin: 0.5,
      },
    ],
  },
  // You
  egg: {
    items: [
      {
        kind: "orb",
        at: [0.32, 0.7],
        size: 0.9,
        palette: "ocean",
        glass: true,
      },
      { kind: "orb", at: [0.32, 0.7], size: 0.42, palette: "lime" },
      {
        kind: "quarter",
        at: [-0.52, 0.76],
        size: 0.7,
        palette: "magenta",
        turn: [0, 0.1, 0.25],
      },
      {
        kind: "stack",
        at: [-0.35, -0.72],
        size: 0.95,
        palette: "violet",
        layers: 3,
        round: true,
        turn: [0.08, 0, 0],
      },
    ],
    wires: [
      {
        points: [
          [-0.95, -0.58],
          [0.4, -0.62],
          [0.95, -0.95],
        ],
        nodes: true,
      },
    ],
  },
  podium: {
    items: [
      { kind: "star", at: [0, 0.74], size: 0.95, palette: "sunset", spin: 0.8 },
      {
        kind: "stack",
        at: [0, -0.74],
        size: 1.2,
        palette: "violet",
        layers: 3,
        round: true,
        turn: [0.08, 0, 0],
      },
      { kind: "orb", at: [-0.62, 0.62], size: 0.3, palette: "candy" },
      { kind: "orb", at: [0.64, 0.86], size: 0.22, palette: "lime" },
    ],
  },
  lone: {
    items: [
      { kind: "orb", at: [0.3, 0.7], size: 0.7, palette: "violet" },
      {
        kind: "ring",
        at: [-0.4, -0.72],
        size: 0.8,
        palette: "ocean",
        turn: [0.1, 0, 0],
      },
    ],
  },
} satisfies Record<string, Scene>;

export type StoryScene = keyof typeof STORY;

// The landing's hero, around the story preview: a wide canvas, shapes on every side.
const HERO = {
  items: [
    {
      kind: "stack",
      at: [-0.66, 0.5],
      size: 0.72,
      palette: "magenta",
      layers: 4,
      turn: [0.06, 0.12, 0],
      spin: 0.3,
    },
    {
      kind: "halfpipe",
      at: [0.7, 0.55],
      size: 0.8,
      palette: "ocean",
      turn: [0, -0.18, 0],
    },
    { kind: "orb", at: [0.74, -0.38], size: 0.34, palette: "lime" },
    {
      kind: "star",
      at: [-0.72, -0.42],
      size: 0.4,
      palette: "chrome",
      spin: 0.8,
    },
    {
      kind: "cube",
      at: [0.5, -0.8, -0.5],
      size: 0.32,
      palette: "violet",
      glass: true,
      turn: [0.1, 0.1, 0],
      spin: 0.5,
    },
    {
      kind: "quarter",
      at: [-0.5, -0.82, -0.6],
      size: 0.55,
      palette: "sunset",
      turn: [0, 0.1, 0],
    },
  ],
  wires: [
    {
      points: [
        [-0.95, 0.05],
        [-0.35, 0.12],
        [-0.3, 0.8],
      ],
      nodes: true,
    },
    {
      points: [
        [0.95, -0.1],
        [0.35, -0.05],
        [0.3, -0.8],
      ],
      nodes: true,
    },
  ],
} satisfies Scene;

// One object in the middle, for a bento card or the persona reveal.
function single(item: Omit<SceneItem, "at" | "size">, size = 1.6): Scene {
  return { items: [{ ...item, at: [0, 0], size }] };
}

const BENTO = {
  "bento-stack": single({
    kind: "stack",
    palette: "magenta",
    layers: 4,
    turn: [0.08, 0.1, 0],
    spin: 0.4,
  }),
  "bento-ring": single({
    kind: "ring",
    palette: "aurora",
    turn: [0.1, 0, 0.05],
    spin: 0.5,
  }),
  "bento-star": single({ kind: "star", palette: "sunset", spin: 0.8 }),
  "bento-cube": single(
    {
      kind: "cube",
      palette: "ocean",
      glass: true,
      turn: [0.1, 0.12, 0],
      spin: 0.5,
    },
    1.2,
  ),
  "bento-pipe": single({
    kind: "halfpipe",
    palette: "violet",
    turn: [0, -0.15, 0],
  }),
} satisfies Record<string, Scene>;

// Each persona's own composition (US-12), centred in its square.
const PERSONA = {
  "persona-night-owl": {
    items: [
      { kind: "orb", at: [0.1, 0.1], size: 1.3, palette: "violet" },
      { kind: "orb", at: [0.38, 0.3, 0.4], size: 1.05, palette: "chrome" },
      { kind: "star", at: [-0.6, 0.6], size: 0.4, palette: "chrome", spin: 1 },
      {
        kind: "star",
        at: [0.62, -0.62],
        size: 0.28,
        palette: "chrome",
        spin: 1,
      },
    ],
  },
  "persona-early-bird": {
    items: [
      { kind: "orb", at: [0, 0.15], size: 1.2, palette: "sunset" },
      { kind: "halfpipe", at: [0, -0.1, -0.4], size: 2, palette: "ember" },
      {
        kind: "lens",
        at: [-0.58, -0.55],
        size: 0.6,
        palette: "lime",
        turn: [0, 0, 0.2],
      },
    ],
  },
  "persona-marathoner": {
    items: [
      {
        kind: "capsule",
        at: [0, 0],
        size: 1.9,
        palette: "ocean",
        turn: [0, 0, 0.06],
      },
      {
        kind: "halfpipe",
        at: [0, 0, -0.5],
        size: 1.8,
        palette: "violet",
        turn: [0, 0, 0],
      },
      { kind: "orb", at: [0.6, 0.55], size: 0.4, palette: "lime" },
    ],
  },
  "persona-weekend-warrior": {
    items: [
      {
        kind: "star",
        at: [-0.25, 0.2],
        size: 1.2,
        palette: "ember",
        spin: 0.6,
      },
      {
        kind: "star",
        at: [0.45, -0.35],
        size: 0.8,
        palette: "sunset",
        spin: -0.8,
      },
    ],
  },
  "persona-guardian": {
    items: [
      {
        kind: "lens",
        at: [0, 0],
        size: 1.9,
        palette: "lime",
        turn: [0, 0.08, 0],
      },
      {
        kind: "orb",
        at: [0, 0.05, 0.5],
        size: 0.55,
        palette: "chrome",
        glass: true,
      },
    ],
  },
  "persona-polyglot": {
    items: [
      { kind: "orb", at: [-0.45, 0.45], size: 0.6, palette: "sunset" },
      {
        kind: "cube",
        at: [0.45, 0.45],
        size: 0.55,
        palette: "ocean",
        turn: [0.08, 0.12, 0],
        spin: 0.5,
      },
      {
        kind: "star",
        at: [-0.45, -0.45],
        size: 0.62,
        palette: "lime",
        spin: 1,
      },
      {
        kind: "disc",
        at: [0.45, -0.45],
        size: 0.62,
        palette: "candy",
        turn: [0.2, 0, 0],
      },
    ],
  },
  "persona-builder": {
    items: [
      {
        kind: "cube",
        at: [-0.3, -0.45],
        size: 0.7,
        palette: "ember",
        turn: [0.06, 0.12, 0],
      },
      {
        kind: "cube",
        at: [0.35, -0.45],
        size: 0.7,
        palette: "sunset",
        turn: [0.06, 0.05, 0],
      },
      {
        kind: "cube",
        at: [0.02, 0.3],
        size: 0.7,
        palette: "candy",
        turn: [0.06, 0.2, 0],
      },
    ],
  },
  "persona-metronome": {
    items: [
      {
        kind: "stack",
        at: [0, 0],
        size: 1.6,
        palette: "ocean",
        layers: 5,
        round: true,
        turn: [0.08, 0, 0],
        spin: 0.4,
      },
    ],
  },
  "persona-sprinter": {
    items: [
      {
        kind: "quarter",
        at: [-0.2, 0.05],
        size: 1.6,
        palette: "candy",
        turn: [0, 0.08, 0],
      },
      {
        kind: "capsule",
        at: [0.4, -0.45],
        size: 1,
        palette: "magenta",
        turn: [0, 0, 0.25],
      },
    ],
  },
  "persona-comeback": {
    items: [
      {
        kind: "ring",
        at: [0, 0],
        size: 1.8,
        palette: "aurora",
        turn: [0.15, 0.05, 0],
        spin: 0.6,
      },
      { kind: "orb", at: [0, 0], size: 0.55, palette: "lime" },
    ],
  },
  "persona-collaborator": {
    items: [
      {
        kind: "halfpipe",
        at: [-0.35, 0],
        size: 1.25,
        palette: "violet",
        turn: [0, 0.18, 0.25],
      },
      {
        kind: "halfpipe",
        at: [0.35, 0],
        size: 1.25,
        palette: "candy",
        turn: [0, -0.18, -0.25],
      },
    ],
  },
  "persona-explorer": {
    items: [
      {
        kind: "orb",
        at: [-0.1, 0.1],
        size: 1.15,
        palette: "ocean",
        glass: true,
      },
      {
        kind: "ring",
        at: [-0.1, 0.1],
        size: 1.7,
        palette: "sunset",
        turn: [0.1, 0, 0.1],
        spin: 0.5,
      },
      { kind: "star", at: [0.6, 0.6], size: 0.36, palette: "chrome", spin: 1 },
    ],
  },
  "persona-minimalist": {
    items: [{ kind: "orb", at: [0, 0], size: 1.2, palette: "chrome" }],
  },
} satisfies Record<string, Scene>;

export const SCENES: Record<string, Scene> = {
  ...STORY,
  hero: HERO,
  ...BENTO,
  ...PERSONA,
};

export type SceneName =
  | StoryScene
  | "hero"
  | keyof typeof BENTO
  | keyof typeof PERSONA;
