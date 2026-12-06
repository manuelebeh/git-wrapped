// Opening sequence (docs/design.md §9): a starfield that accelerates into a jump, then a
// title card. Pure functions, drawn by src/components/intro/WarpCanvas.tsx.

/** Moments of the intro, in ms from its start. */
export const INTRO = {
  /** The jump: the stars stretch to their longest, then the flash. */
  jump: 1600,
  /** The shortest the intro plays, even if the page is ready sooner. */
  minimum: 3400,
  /** The longest it waits for the page before lifting anyway. */
  maximum: 12000,
  /** The reveal at the end: the overlay fades and zooms away. */
  reveal: 800,
} as const;

/** Speeds, in screens per second. */
export const SPEED = { cruise: 0.15, jump: 4 } as const;

export interface Star {
  /** Position across the field, -1 to 1. */
  x: number;
  y: number;
  /** Distance, 1 far to 0 near. */
  z: number;
  /** Index into the palette. */
  tint: number;
}

const easeOut = (k: number) => 1 - (1 - k) ** 3;

/** Speed of the intro at `elapsed` ms: a slow cruise, a cubic build to the jump, then a stop. */
export function introSpeed(elapsed: number): number {
  if (elapsed < INTRO.jump) {
    const k = Math.max(elapsed, 0) / INTRO.jump;
    return SPEED.cruise + (SPEED.jump - SPEED.cruise) * k ** 3;
  }
  const k = Math.min((elapsed - INTRO.jump) / 500, 1);
  return SPEED.jump + (SPEED.cruise - SPEED.jump) * easeOut(k);
}

/** A star somewhere on its way, with a tint among `tints` colours. */
export function newStar(random: () => number, tints: number, z = 1): Star {
  return {
    x: random() * 2 - 1,
    y: random() * 2 - 1,
    z,
    tint: Math.floor(random() * tints),
  };
}

export function createStars(
  count: number,
  tints: number,
  random: () => number,
): Star[] {
  return Array.from({ length: count }, () =>
    newStar(random, tints, 0.05 + random() * 0.95),
  );
}

/** Moves a star toward the viewer; one that passed or left the screen starts again far away. */
export function advanceStar(
  star: Star,
  speed: number,
  seconds: number,
  random: () => number,
  tints: number,
): Star {
  const z = star.z - speed * 0.5 * seconds;
  if (z <= 0.03 || Math.hypot(star.x, star.y) / z > 3) {
    return newStar(random, tints);
  }
  return { ...star, z };
}

/** Where a star is on screen, relative to the centre, in units of `focal`. */
export function project(star: Star, focal: number, z = star.z) {
  return { x: (star.x / z) * focal, y: (star.y / z) * focal };
}

/** How far the tail of a star reaches back in z: longer as the speed grows. */
export function trail(speed: number): number {
  return Math.min(speed * 0.12, 0.5);
}

/** Brightness of a star, 0 far to 1 near. */
export function brightness(star: Star): number {
  return (1 - star.z) ** 1.2;
}
