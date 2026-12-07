// The 3D compositions (docs/design.md §5): glossy solids in the language of the GitHub
// Universe posters — stacked extrusions, half-pipes, arches, orbs, four-point stars, glass
// cubes, cones, blobs, keycaps — with fine white wires. Pure data, rendered by SceneCanvas.tsx.
//
// Coordinates: x and y run from -1 to 1 across the canvas (its half width / half height), so
// the same scene fits the 9:16 story frame and a wide hero. In story scenes the middle band
// (|y| < 0.35) stays clear for the type (design §1), except small solids cut by the frame's
// edge (|x| > 0.85). `size` is in the canvas's size unit (SceneCanvas.tsx, useFrameUnits).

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
  | "arc" // half a torus
  | "star" // four-point star, extruded and bevelled
  | "halfpipe" // half of a thick ring, standing (an arch)
  | "quarter" // quarter disc, extruded (the "odd hero" fan)
  | "lens" // two arcs meeting in points, extruded (a petal)
  | "orb" // sphere
  | "blob" // soft, bumpy sphere
  | "cone" // cone
  | "cube" // rounded cube
  | "keycap" // hollow rounded square, extruded (a frame)
  | "capsule"; // pill-shaped rod

export interface SceneItem {
  kind: ShapeKind;
  /** x, y in -1..1 of the canvas; z in size units (toward the viewer is positive). */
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
  /** How the solids arrive: rising from below (default), or bursting out of the centre. */
  enter?: "rise" | "burst";
}

type Extra = Omit<Partial<SceneItem>, "kind" | "at" | "size" | "palette">;

/** A solid at x, y (canvas coordinates). */
function it(
  kind: ShapeKind,
  x: number,
  y: number,
  size: number,
  palette: Palette,
  extra: Extra = {},
): SceneItem {
  return { kind, at: [x, y], size, palette, ...extra };
}

/** A solid at x, y, z: behind (negative z) or in front of the others. */
function deep(
  kind: ShapeKind,
  x: number,
  y: number,
  z: number,
  size: number,
  palette: Palette,
  extra: Extra = {},
): SceneItem {
  return { kind, at: [x, y, z], size, palette, ...extra };
}

const STORY = {
  // Around the avatar and the name: a loose ring, open in the middle.
  ring: {
    enter: "burst",
    items: [
      it("stack", -0.55, 0.78, 0.8, "magenta", {
        layers: 4,
        turn: [0.06, 0.12, 0],
        spin: 0.3,
      }),
      it("halfpipe", 0.5, 0.8, 0.85, "ocean", { turn: [0, -0.15, 0] }),
      it("orb", 0.05, 0.92, 0.32, "lime"),
      it("star", 0.92, 0.42, 0.42, "chrome", { spin: 0.8 }),
      it("lens", -0.95, 0.3, 0.6, "candy", { turn: [0, 0.1, 0.2] }),
      it("quarter", -0.6, -0.78, 0.75, "sunset", { turn: [0, 0.1, 0] }),
      it("ring", 0.55, -0.76, 0.7, "aurora", {
        turn: [0.1, 0, 0.05],
        spin: 0.5,
      }),
      it("cube", 0.02, -0.92, 0.36, "violet", {
        glass: true,
        turn: [0.1, 0.1, 0],
        spin: 0.5,
      }),
      it("capsule", 0.95, -0.3, 0.55, "magenta", { turn: [0, 0, 0.2] }),
      it("blob", -0.95, -0.38, 0.4, "ocean"),
    ],
    wires: [
      {
        points: [
          [-0.95, 0.55],
          [-0.4, 0.6],
          [-0.3, 0.98],
        ],
        nodes: true,
      },
      {
        points: [
          [0.95, -0.55],
          [0.35, -0.58],
          [0.25, -0.98],
        ],
        nodes: true,
      },
    ],
  },
  stack: {
    items: [
      it("stack", 0.42, 0.68, 1.1, "magenta", {
        layers: 4,
        turn: [0.06, 0.1, 0],
        spin: 0.4,
      }),
      it("orb", -0.62, 0.8, 0.42, "lime"),
      deep("star", -0.2, 0.55, -0.5, 0.3, "chrome", { spin: 1 }),
      it("halfpipe", -0.45, -0.7, 1.15, "ocean", { turn: [0.02, 0.18, 0] }),
      it("star", 0.62, -0.62, 0.48, "chrome", { spin: 1 }),
      it("capsule", 0.95, -0.15, 0.45, "candy", { turn: [0, 0, 0.3] }),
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
      it("disc", -0.48, 0.72, 1.05, "violet", { turn: [0.18, 0.06, 0] }),
      deep("disc", -0.24, 0.6, 0.6, 0.7, "candy", { turn: [0.2, -0.08, 0] }),
      it("orb", 0.6, 0.82, 0.36, "sunset"),
      deep("cone", 0.25, 0.92, -0.4, 0.4, "ocean", {
        turn: [0.05, 0, 0.1],
        spin: 0.4,
      }),
      it("ring", 0.46, -0.66, 1, "aurora", { turn: [0.1, 0, 0.05], spin: 0.5 }),
      it("cube", -0.58, -0.72, 0.48, "ocean", {
        glass: true,
        turn: [0.08, 0.12, 0],
        spin: 0.6,
      }),
      it("blob", -0.95, -0.2, 0.36, "magenta"),
      it("star", 0.96, 0.2, 0.3, "chrome", { spin: 1 }),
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
      it("halfpipe", 0.38, 0.66, 1.2, "sunset", { turn: [0, -0.12, 0] }),
      it("quarter", -0.5, 0.72, 0.9, "violet", { turn: [0, 0.08, 0] }),
      deep("orb", 0.38, 0.5, 0.5, 0.26, "lime"),
      it("lens", -0.42, -0.68, 0.95, "lime", {
        turn: [0, 0.1, 0.12],
        spin: 0.3,
      }),
      it("orb", 0.58, -0.74, 0.4, "chrome", { glass: true }),
      it("keycap", 0.1, -0.92, 0.4, "candy", {
        turn: [0.12, 0.1, 0],
        spin: 0.4,
      }),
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
      it("cube", 0.5, 0.5, 0.5, "violet", { turn: [0.06, 0.12, 0] }),
      it("cube", 0.5, 0.72, 0.5, "candy", { turn: [0.06, 0.04, 0] }),
      it("cube", 0.5, 0.94, 0.5, "magenta", { turn: [0.06, 0.18, 0] }),
      it("cube", -0.55, 0.75, 0.62, "ocean", {
        glass: true,
        turn: [0.1, 0.1, 0.05],
        spin: 0.5,
      }),
      it("stack", -0.38, -0.7, 1, "lime", {
        layers: 3,
        round: true,
        turn: [0.08, 0, 0],
      }),
      it("star", 0.6, -0.66, 0.42, "sunset", { spin: 1 }),
    ],
  },
  merge: {
    items: [
      it("halfpipe", -0.42, 0.7, 1, "ocean", { turn: [0, 0.2, 0.25] }),
      it("halfpipe", 0.42, 0.7, 1, "magenta", { turn: [0, -0.2, -0.25] }),
      it("orb", 0, 0.9, 0.32, "lime"),
      it("capsule", -0.55, -0.8, 0.9, "aurora", { turn: [0, 0, 0.18] }),
      it("disc", 0.55, -0.78, 0.75, "candy", { turn: [0.2, 0.1, 0] }),
      it("star", 0, -0.95, 0.3, "chrome", { spin: 1 }),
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
    items: [
      ...(["aurora", "ocean", "violet", "candy", "magenta"] as const).map(
        (palette, i) =>
          it("cube", -0.75 + i * 0.375, -0.86 + (i % 2) * 0.05, 0.32, palette, {
            turn: [0.08, 0.12, 0],
          }),
      ),
      it("orb", 0.92, 0.9, 0.3, "ocean", { glass: true }),
      it("star", -0.92, 0.92, 0.26, "chrome", { spin: 1 }),
    ],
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
  chain: {
    items: [
      it("capsule", -0.55, 0.72, 0.75, "ocean", { turn: [0, 0, 0.12] }),
      it("capsule", 0, 0.82, 0.75, "aurora", { turn: [0, 0, -0.1] }),
      it("capsule", 0.55, 0.7, 0.75, "violet", { turn: [0, 0, 0.14] }),
      it("ring", -0.5, -0.68, 0.85, "violet", { turn: [0.1, 0, 0], spin: 0.6 }),
      it("orb", 0.52, -0.74, 0.5, "ocean", { glass: true }),
      it("cone", 0.1, -0.92, 0.36, "candy", { spin: 0.4 }),
    ],
  },
  orbit: {
    items: [
      it("ring", 0.3, 0.7, 1.25, "ocean", {
        turn: [0.12, 0.04, 0.08],
        spin: 0.3,
      }),
      it("orb", 0.3, 0.7, 0.48, "violet"),
      it("orb", -0.6, 0.86, 0.24, "sunset"),
      deep("blob", -0.5, 0.55, -0.4, 0.42, "candy"),
      it("quarter", -0.42, -0.72, 0.95, "aurora", { turn: [0, 0.1, 0.5] }),
      it("star", 0.56, -0.72, 0.4, "chrome", { spin: 1 }),
      it("keycap", 0.95, -0.25, 0.4, "magenta", {
        turn: [0.1, -0.1, 0.1],
        spin: 0.3,
      }),
    ],
  },
  sun: {
    items: [
      it("orb", 0, 0.74, 0.75, "sunset"),
      deep("halfpipe", 0, 0.8, -0.6, 1.25, "violet"),
      it("lens", -0.55, -0.72, 0.8, "ocean", { turn: [0, 0.1, -0.15] }),
      it("lens", 0.55, -0.72, 0.8, "aurora", { turn: [0, -0.1, 0.15] }),
      it("orb", -0.85, 0.9, 0.2, "chrome"),
      it("star", 0.85, 0.55, 0.3, "chrome", { spin: 1 }),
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
  cluster: {
    items: [
      it("orb", -0.55, 0.72, 0.5, "sunset"),
      it("cube", -0.12, 0.84, 0.42, "ocean", {
        turn: [0.08, 0.14, 0],
        spin: 0.5,
      }),
      it("star", 0.3, 0.68, 0.46, "lime", { spin: 1 }),
      it("disc", 0.68, 0.86, 0.5, "candy", { turn: [0.2, 0, 0] }),
      it("stack", 0.42, -0.72, 0.95, "ember", {
        layers: 4,
        turn: [0.06, 0.1, 0],
        spin: 0.4,
      }),
      it("quarter", -0.5, -0.72, 0.85, "violet", { turn: [0, 0.1, 0] }),
      it("cone", -0.95, -0.25, 0.4, "magenta", { turn: [0, 0, -0.15] }),
    ],
  },
  repo: {
    items: [
      it("stack", -0.42, 0.78, 0.95, "ember", {
        layers: 5,
        turn: [0.06, 0.1, 0],
        spin: 0.4,
      }),
      it("orb", 0.55, 0.84, 0.4, "ocean", { glass: true }),
      deep("arc", 0.3, 0.6, -0.4, 0.6, "violet"),
      it("halfpipe", 0.45, -0.7, 1.1, "magenta", { turn: [0, -0.16, 0] }),
      it("cube", -0.55, -0.74, 0.44, "aurora", { turn: [0.08, 0.1, 0] }),
      it("star", -0.95, -0.3, 0.3, "chrome", { spin: 1 }),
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
      it("star", 0.3, 0.7, 1.05, "candy", { spin: 0.6, turn: [0.04, 0, 0] }),
      it("orb", -0.55, 0.82, 0.34, "lime"),
      deep("star", -0.35, 0.58, -0.4, 0.3, "chrome", { spin: 1 }),
      it("ring", -0.42, -0.7, 0.9, "sunset", {
        turn: [0.12, 0, 0.1],
        spin: 0.4,
      }),
      it("star", 0.6, -0.72, 0.42, "chrome", { spin: 1 }),
      it("blob", 0.95, -0.25, 0.4, "violet"),
    ],
  },
  mix: {
    items: [
      it("lens", -0.5, 0.74, 0.85, "aurora", { turn: [0, 0.1, 0.2] }),
      it("halfpipe", 0.42, 0.68, 0.9, "violet", { turn: [0, -0.15, 0] }),
      it("capsule", -0.48, -0.72, 0.8, "sunset", { turn: [0, 0, 0.2] }),
      it("cube", 0.5, -0.72, 0.5, "candy", {
        glass: true,
        turn: [0.1, 0.1, 0],
        spin: 0.5,
      }),
      it("keycap", 0.02, -0.94, 0.38, "ocean", {
        turn: [0.15, 0, 0],
        spin: 0.4,
      }),
      it("orb", 0.92, 0.32, 0.22, "lime"),
    ],
  },
  egg: {
    items: [
      it("orb", 0.32, 0.72, 0.9, "ocean", { glass: true }),
      it("orb", 0.32, 0.72, 0.42, "lime"),
      it("quarter", -0.52, 0.78, 0.7, "magenta", { turn: [0, 0.1, 0.25] }),
      it("stack", -0.35, -0.72, 0.95, "violet", {
        layers: 3,
        round: true,
        turn: [0.08, 0, 0],
      }),
      it("cone", 0.5, -0.78, 0.5, "sunset", { spin: 0.3 }),
      it("star", 0.95, 0.3, 0.28, "chrome", { spin: 1 }),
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
      it("star", 0, 0.76, 0.95, "sunset", { spin: 0.8 }),
      it("stack", 0, -0.76, 1.2, "violet", {
        layers: 3,
        round: true,
        turn: [0.08, 0, 0],
      }),
      it("orb", -0.62, 0.64, 0.3, "candy"),
      it("orb", 0.64, 0.88, 0.22, "lime"),
      it("star", -0.7, -0.6, 0.3, "chrome", { spin: 1 }),
      it("star", 0.72, -0.55, 0.26, "chrome", { spin: -1 }),
    ],
  },
  // Slides that fill the frame (lists, bars): the solids keep to the corners and run off them.
  corners: {
    items: [
      it("halfpipe", -0.77, 0.85, 0.85, "ocean", { turn: [0, 0.2, 0.3] }),
      it("orb", 0.76, 0.87, 0.36, "lime"),
      it("star", 0.82, 0.27, 0.22, "chrome", { spin: 1 }),
      deep("blob", -0.86, 0.05, -0.5, 0.32, "magenta"),
      it("capsule", -0.81, -0.85, 0.8, "aurora", { turn: [0, 0, 0.2] }),
      it("disc", 0.8, -0.86, 0.72, "candy", { turn: [0.2, 0.1, 0] }),
    ],
  },
  cornersWarm: {
    items: [
      it("orb", -0.74, 0.86, 0.5, "sunset"),
      it("lens", 0.8, 0.85, 0.7, "ember", { turn: [0, -0.1, 0.3] }),
      it("cone", -0.84, 0.18, 0.3, "candy", { turn: [0, 0, -0.2] }),
      it("keycap", 0.84, -0.09, 0.34, "violet", {
        turn: [0.1, -0.1, 0.1],
        spin: 0.3,
      }),
      it("quarter", -0.8, -0.86, 0.8, "magenta", { turn: [0, 0.1, 0] }),
      it("star", 0.77, -0.85, 0.32, "chrome", { spin: 1 }),
    ],
  },
  cornersPink: {
    items: [
      it("ring", 0.76, 0.85, 0.85, "magenta", {
        turn: [0.12, 0.04, 0.08],
        spin: 0.3,
      }),
      it("orb", -0.77, 0.87, 0.3, "ocean", { glass: true }),
      it("star", -0.82, 0.32, 0.24, "chrome", { spin: 1 }),
      it("arc", 0.84, -0.27, 0.5, "aurora", { turn: [0, 0, 0.25] }),
      it("stack", -0.76, -0.85, 0.7, "violet", {
        layers: 3,
        round: true,
        turn: [0.06, 0.12, 0],
        spin: 0.3,
      }),
      it("cube", 0.77, -0.86, 0.32, "lime", { turn: [0.1, 0.1, 0], spin: 0.5 }),
    ],
  },
  lone: {
    items: [
      it("orb", 0.3, 0.72, 0.7, "violet"),
      it("ring", -0.4, -0.72, 0.8, "ocean", { turn: [0.1, 0, 0] }),
      it("star", -0.6, 0.85, 0.26, "chrome", { spin: 1 }),
    ],
  },
} satisfies Record<string, Scene>;

export type StoryScene = keyof typeof STORY;

// The opening title card: the name in the middle of the screen, solids all around it.
const INTRO = {
  enter: "burst",
  items: [
    it("stack", -0.62, 0.55, 0.9, "magenta", {
      layers: 4,
      turn: [0.06, 0.12, 0],
      spin: 0.3,
    }),
    it("halfpipe", 0.62, 0.62, 0.95, "ocean", { turn: [0, -0.18, 0] }),
    it("orb", 0.05, 0.85, 0.4, "lime"),
    it("ring", -0.15, -0.8, 0.8, "aurora", { turn: [0.1, 0, 0.05], spin: 0.5 }),
    it("star", -0.88, -0.1, 0.5, "chrome", { spin: 0.8 }),
    it("lens", 0.88, -0.05, 0.75, "candy", { turn: [0, 0.1, 0.2] }),
    it("quarter", -0.6, -0.7, 0.8, "sunset", { turn: [0, 0.1, 0] }),
    it("cube", 0.6, -0.72, 0.55, "violet", {
      glass: true,
      turn: [0.1, 0.1, 0],
      spin: 0.5,
    }),
    deep("blob", 0.35, 0.82, -0.6, 0.45, "violet"),
    deep("cone", -0.35, 0.88, -0.6, 0.4, "ember", { spin: 0.4 }),
    deep("keycap", 0.92, 0.85, -0.4, 0.45, "ocean", {
      turn: [0.1, -0.1, 0.1],
      spin: 0.3,
    }),
    deep("capsule", -0.92, 0.8, -0.4, 0.55, "candy", { turn: [0, 0, 0.2] }),
    deep("orb", 0.35, -0.9, -0.3, 0.3, "sunset"),
    deep("star", -0.35, -0.95, -0.3, 0.3, "chrome", { spin: -1 }),
  ],
  wires: [
    {
      points: [
        [-0.98, 0.3],
        [-0.45, 0.3],
        [-0.4, 0.98],
      ],
      nodes: true,
    },
    {
      points: [
        [0.98, -0.35],
        [0.42, -0.35],
        [0.38, -0.98],
      ],
      nodes: true,
    },
  ],
} satisfies Scene;

// The landing's hero, framing the centered title and form: shapes and wires around the edges.
const HERO = {
  items: [
    it("stack", -0.76, 0.48, 0.72, "magenta", {
      layers: 4,
      turn: [0.06, 0.12, 0],
      spin: 0.3,
    }),
    it("halfpipe", 0.78, 0.5, 0.8, "ocean", { turn: [0, -0.18, 0] }),
    it("orb", 0.78, -0.42, 0.34, "lime"),
    it("star", -0.76, -0.42, 0.4, "chrome", { spin: 0.8 }),
    deep("cube", 0.62, -0.78, -0.5, 0.32, "violet", {
      glass: true,
      turn: [0.1, 0.1, 0],
      spin: 0.5,
    }),
    deep("quarter", -0.62, -0.78, -0.6, 0.55, "sunset", { turn: [0, 0.1, 0] }),
    deep("blob", -0.56, 0.82, -0.6, 0.3, "ocean"),
    deep("keycap", 0.58, 0.82, -0.5, 0.3, "candy", {
      turn: [0.1, 0.1, 0],
      spin: 0.4,
    }),
    deep("cone", 0.9, 0.04, -0.3, 0.3, "ember", { spin: 0.4 }),
  ],
  wires: [
    {
      points: [
        [-0.92, 0.08],
        [-0.66, 0.18],
        [-0.54, 0.78],
      ],
      nodes: true,
    },
    {
      points: [
        [0.92, -0.08],
        [0.66, -0.18],
        [0.58, -0.74],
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
    turn: [0.15, 0, 0.05],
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
  "bento-orb": single({ kind: "orb", palette: "candy" }, 1.2),
  "bento-blob": single({ kind: "blob", palette: "ocean" }, 1.3),
  "bento-cone": single({ kind: "cone", palette: "ember", spin: 0.5 }, 1.4),
  "bento-keycap": single(
    { kind: "keycap", palette: "violet", turn: [0.12, 0.1, 0], spin: 0.5 },
    1.4,
  ),
  "bento-lens": single({
    kind: "lens",
    palette: "lime",
    turn: [0, 0.1, 0.15],
    spin: 0.4,
  }),
  "bento-quarter": single(
    { kind: "quarter", palette: "sunset", turn: [0, 0.12, 0] },
    1.4,
  ),
  "bento-arc": single({ kind: "arc", palette: "candy", turn: [0.05, 0.1, 0] }),
} satisfies Record<string, Scene>;

export type BentoScene = keyof typeof BENTO;
export const BENTO_POOL = Object.keys(BENTO) as BentoScene[];

// Each persona's own composition (US-12), centred in its square.
const PERSONA = {
  "persona-night-owl": {
    items: [
      it("orb", 0.1, 0.1, 1.3, "violet"),
      deep("orb", 0.38, 0.3, 0.4, 1.05, "chrome"),
      it("star", -0.6, 0.6, 0.4, "chrome", { spin: 1 }),
      it("star", 0.62, -0.62, 0.28, "chrome", { spin: 1 }),
    ],
  },
  "persona-early-bird": {
    items: [
      it("orb", 0, 0.15, 1.2, "sunset"),
      deep("halfpipe", 0, -0.1, -0.4, 2, "ember"),
      it("lens", -0.58, -0.55, 0.6, "lime", { turn: [0, 0, 0.2] }),
    ],
  },
  "persona-marathoner": {
    items: [
      it("capsule", 0, 0, 1.9, "ocean", { turn: [0, 0, 0.06] }),
      deep("halfpipe", 0, 0, -0.5, 1.8, "violet"),
      it("orb", 0.6, 0.55, 0.4, "lime"),
    ],
  },
  "persona-weekend-warrior": {
    items: [
      it("star", -0.25, 0.2, 1.2, "ember", { spin: 0.6 }),
      it("star", 0.45, -0.35, 0.8, "sunset", { spin: -0.8 }),
    ],
  },
  "persona-guardian": {
    items: [
      it("lens", 0, 0, 1.9, "lime", { turn: [0, 0.08, 0] }),
      deep("orb", 0, 0.05, 0.5, 0.55, "chrome", { glass: true }),
    ],
  },
  "persona-polyglot": {
    items: [
      it("orb", -0.45, 0.45, 0.6, "sunset"),
      it("cube", 0.45, 0.45, 0.55, "ocean", {
        turn: [0.08, 0.12, 0],
        spin: 0.5,
      }),
      it("star", -0.45, -0.45, 0.62, "lime", { spin: 1 }),
      it("disc", 0.45, -0.45, 0.62, "candy", { turn: [0.2, 0, 0] }),
    ],
  },
  "persona-builder": {
    items: [
      it("cube", -0.3, -0.45, 0.7, "ember", { turn: [0.06, 0.12, 0] }),
      it("cube", 0.35, -0.45, 0.7, "sunset", { turn: [0.06, 0.05, 0] }),
      it("cube", 0.02, 0.3, 0.7, "candy", { turn: [0.06, 0.2, 0] }),
    ],
  },
  "persona-metronome": {
    items: [
      it("stack", 0, 0, 1.6, "ocean", {
        layers: 5,
        round: true,
        turn: [0.08, 0, 0],
        spin: 0.4,
      }),
    ],
  },
  "persona-sprinter": {
    items: [
      it("quarter", -0.2, 0.05, 1.6, "candy", { turn: [0, 0.08, 0] }),
      it("capsule", 0.4, -0.45, 1, "magenta", { turn: [0, 0, 0.25] }),
    ],
  },
  "persona-comeback": {
    items: [
      it("ring", 0, 0, 1.8, "aurora", { turn: [0.15, 0.05, 0], spin: 0.6 }),
      it("orb", 0, 0, 0.55, "lime"),
    ],
  },
  "persona-collaborator": {
    items: [
      it("halfpipe", -0.35, 0, 1.25, "violet", { turn: [0, 0.18, 0.25] }),
      it("halfpipe", 0.35, 0, 1.25, "candy", { turn: [0, -0.18, -0.25] }),
    ],
  },
  "persona-explorer": {
    items: [
      it("orb", -0.1, 0.1, 1.15, "ocean", { glass: true }),
      it("ring", -0.1, 0.1, 1.7, "sunset", { turn: [0.15, 0, 0.1], spin: 0.5 }),
      it("star", 0.6, 0.6, 0.36, "chrome", { spin: 1 }),
    ],
  },
  "persona-minimalist": {
    items: [it("orb", 0, 0, 1.2, "chrome")],
  },
} satisfies Record<string, Scene>;

export const SCENES: Record<string, Scene> = {
  ...STORY,
  intro: INTRO,
  hero: HERO,
  ...BENTO,
  ...PERSONA,
};

export type SceneName =
  | StoryScene
  | "intro"
  | "hero"
  | BentoScene
  | keyof typeof PERSONA;
