// Background art of the story (docs/design.md §5): a soft intensity field mapped through the
// chapter's ramp. Pure functions, drawn by src/components/story/StoryArt.tsx.

export const ART_KINDS = ["ripples", "rings", "blobs", "cells"] as const;

export type ArtKind = (typeof ART_KINDS)[number];

/** One loop of the art, in ms. */
export const ART_LOOP = 5600;

type Rgb = [number, number, number];

const clamp01 = (x: number) => Math.min(Math.max(x, 0), 1);

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * How much art is allowed at height `v` (0 top, 1 bottom): none in the band from 35% to
 * 65% where the text sits, full above 22% and below 78%.
 */
export function bandMask(v: number): number {
  return 1 - smoothstep(0.22, 0.35, v) * (1 - smoothstep(0.65, 0.78, v));
}

/** Centres of the blobs (x, y pairs), along a diagonal near the top and bottom edges. */
const BLOB_CENTRES = [0.85, 0.06, 0.3, 0.16, 0.72, 0.88, 0.15, 0.97];

/** Deterministic value in [0, 1) for a grid cell. */
function hash(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Intensity of the field, before the mask, in [0, 1].
 * `u` 0 to 1 across, `v` 0 to 1 down, `aspect` height / width, `phase` 0 to 2π over a loop.
 */
export function fieldIntensity(
  kind: ArtKind,
  u: number,
  v: number,
  aspect: number,
  phase: number,
): number {
  const distance = (cx: number, cy: number) =>
    Math.hypot(u - cx, (v - cy) * aspect);

  switch (kind) {
    case "ripples": {
      // Waves born at the top and bottom edges, drifting toward the middle.
      let f = 0;
      for (const cy of [-0.04, 1.04]) {
        const d = distance(0.5, cy);
        const wave = 0.5 + 0.5 * Math.cos(d * 17 - phase);
        f = Math.max(f, wave * Math.exp(-d * 1.6));
      }
      return clamp01(f * 1.25);
    }
    case "rings": {
      // A large ring across the top and a disc rising from a bottom corner.
      const top = distance(0.78, -0.22);
      const ring = Math.exp(-((top - 0.72) ** 2) / 0.03);
      const bands = 0.5 + 0.5 * Math.cos(top * 15 + phase);
      const bottom = distance(0.12, 1.02);
      const radius = 0.62 + 0.04 * Math.sin(phase);
      const disc =
        smoothstep(radius, radius - 0.3, bottom) *
        (0.6 + 0.4 * Math.cos(bottom * 14 - phase));
      return clamp01(Math.max(ring * (0.6 + 0.4 * bands), disc));
    }
    case "blobs": {
      // Soft shapes along a diagonal, undulating, with contour bands.
      let f = 0;
      for (let i = 0; i < BLOB_CENTRES.length; i += 2) {
        const wobble = 0.05 * Math.sin(phase + i * 0.85);
        const d = distance(
          BLOB_CENTRES[i] + wobble,
          BLOB_CENTRES[i + 1] - wobble / aspect,
        );
        f += Math.exp(-(d * d) / 0.07);
      }
      return clamp01(f * (0.75 + 0.25 * Math.cos(f * 12 - phase)));
    }
    case "cells": {
      // Rounded squares of a contribution grid, pulsing in a diagonal wave.
      const columns = 7;
      const x = u * columns;
      const y = v * aspect * columns;
      const col = Math.floor(x);
      const row = Math.floor(y);
      const inset = Math.max(Math.abs(x - col - 0.5), Math.abs(y - row - 0.5));
      const inside = smoothstep(0.42, 0.3, inset);
      // Like a contribution grid: about one cell in five empty, the others in four levels.
      const h = hash(col, row);
      const level = h < 0.2 ? 0 : 0.4 + Math.floor((h - 0.2) * 5) * 0.15;
      const pulse = 0.65 + 0.35 * Math.cos(phase - (col + row) * 0.55);
      return clamp01(inside * level * pulse);
    }
  }
}

export function parseHex(hex: string): Rgb {
  const value = hex.trim().replace("#", "");
  return [0, 2, 4].map((i) =>
    Number.parseInt(value.slice(i, i + 2), 16),
  ) as Rgb;
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/**
 * 256 colours, flat RGB: intensity 0 is the ground, low intensity melts from the ground
 * into ramp 1 (the dark halo), then the ramp climbs to its hot core.
 */
export function rampTable(ground: string, ramp: string[]): Uint8ClampedArray {
  const base = parseHex(ground);
  const stops = ramp.map(parseHex);
  const table = new Uint8ClampedArray(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let colour: Rgb;
    if (t < 0.1) colour = base;
    else if (t < 0.3) colour = mix(base, stops[0], smoothstep(0.1, 0.3, t));
    else {
      const position = ((t - 0.3) / 0.7) * (stops.length - 1);
      const k = Math.min(Math.floor(position), stops.length - 2);
      colour = mix(stops[k], stops[k + 1], position - k);
    }
    table.set(colour.map(Math.round), i * 3);
  }
  return table;
}
