// Motion tokens of docs/design.md §6, for the motion package. Mirrors the CSS tokens in
// src/app/globals.css (checked by design.test.ts).

type CubicBezier = [number, number, number, number];

export const EASE = {
  /** Every entrance: fade and rise, no overshoot. */
  enter: [0.25, 0.9, 0.35, 1],
  /** Slide change: fast start, long settle. */
  push: [0.2, 0.6, 0.35, 1],
  /** Number count from 0. */
  count: [0.45, 0, 0.4, 1],
} as const satisfies Record<string, CubicBezier>;

/** Durations in milliseconds. */
export const DURATION = {
  enter: 650,
  push: 380,
  /** Matches public/sounds/digital-counter.wav so the number lands with the sample. */
  count: 1009,
  /** Between siblings entering in reading order. */
  stagger: 100,
  /** From the hero to the body line. */
  staggerBody: 800,
  /** The only motion left with prefers-reduced-motion: an opacity fade. */
  reducedFade: 150,
} as const;

/** Distance of the entrance rise, in px. */
export const RISE = 40;
