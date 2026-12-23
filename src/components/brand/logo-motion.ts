// The 3D logo's entrance (docs/design.md §12), as plain numbers. It appears softly: out of a
// blur, a short way behind, gliding into place with a deformation so slight it is barely seen.
// It stands turned in 3D in its colours, turns white and grey, then faces front, ready to become
// the flat mark. No bounce.

export interface Pose {
  /** Height over the resting place, in logo heights. */
  y: number;
  /** Depth, in logo widths (negative: far away). */
  z: number;
  /** Squash and stretch, from the bottom of the mark. */
  sx: number;
  sy: number;
  /** Turn around the vertical axis, in radians. */
  turn: number;
}

/** [time in s, y, z, sx, sy, turn] */
const KEYS = [
  [0, 0.12, -1.2, 1, 1, -0.7],
  [0.75, 0, 0.03, 0.985, 1.02, 0.44],
  [1.05, 0, 0, 1.012, 0.99, 0.5],
  [1.35, 0, 0, 1, 1, 0.48],
  [1.8, 0, 0, 1, 1, 0.4],
  [2.3, 0, 0, 1, 1, 0],
] as const;

/** When the logo faces front, at rest, in seconds. */
export const SETTLED = KEYS[KEYS.length - 1][0];
/** When the colours start to leave, and for how long, in seconds. */
const MONO_AT = 1.3;
const MONO_FOR = 0.6;

/** [time in s, blur in px]: clear before it stops moving. */
const BLUR = [
  [0, 18],
  [0.45, 5],
  [0.9, 0],
] as const;
/** How long it takes to show, from nothing, in seconds. */
const APPEAR_FOR = 0.35;

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);
const smooth = (p: number) => p * p * (3 - 2 * p);

export function poseAt(time: number): Pose {
  const next = KEYS.findIndex(([at]) => at > time);
  const to = KEYS[next === -1 ? KEYS.length - 1 : Math.max(next, 1)];
  const from = KEYS[next === -1 ? KEYS.length - 1 : Math.max(next, 1) - 1];
  const span = to[0] - from[0];
  const p = span > 0 ? clamp((time - from[0]) / span) : 1;
  // The arrival slows down as it gets there; every other move eases in and out.
  const eased = from[0] === 0 ? 1 - (1 - p) ** 3 : smooth(p);
  const mix = (i: 1 | 2 | 3 | 4 | 5) => from[i] + (to[i] - from[i]) * eased;
  return { y: mix(1), z: mix(2), sx: mix(3), sy: mix(4), turn: mix(5) };
}

/** How blurred the logo is at `time`, in px. */
export function blurAt(time: number): number {
  const next = BLUR.findIndex(([at]) => at > time);
  if (next === -1) return 0;
  const [end, to] = BLUR[Math.max(next, 1)];
  const [start, from] = BLUR[Math.max(next, 1) - 1];
  return from + (to - from) * clamp((time - start) / (end - start));
}

/** How visible the logo is at `time`: 0 (not there yet) to 1. */
export function appearAt(time: number): number {
  return smooth(clamp(time / APPEAR_FOR));
}

/** How far the logo has gone from its colours (0) to white and grey (1) at `time`. */
export function monoAt(time: number): number {
  return smooth(clamp((time - MONO_AT) / MONO_FOR));
}
