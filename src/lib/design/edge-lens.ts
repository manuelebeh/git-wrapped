// Edge lens for the opening sequence: a rounded-rectangle safe zone stays
// pixel-identical, and the rim stretches outward with chromatic fringes.
// The fragment shader in src/components/intro/edge-lens-pass.ts mirrors this math.

import { SPEED } from "./warp";

export interface LensParams {
  /** Share of the frame that stays untouched, 0..1. */
  safeZone: number;
  /** How much of the rim the transition occupies, 0..1. Wider is gentler. */
  falloff: number;
  /** How far rim pixels sample back toward the centre. */
  distortion: number;
  /** Radial split between the red and blue samples, in UV. */
  chroma: number;
  /** Length of the radial streak at the screen edge, in UV. */
  blur: number;
  /** Corner radius of the safe zone, in aspect-corrected units. */
  radius: number;
}

/** Strong rim, the card / Grainient end of the brief. The centre stays clean. */
export const LENS_STRONG: LensParams = {
  safeZone: 0.6,
  falloff: 0.42,
  distortion: 0.55,
  chroma: 0.1,
  blur: 0.05,
  radius: 0.1,
};

/**
 * A gentler rim for a share card's preview. The card carries text right up to its edges (the
 * story's last rows, the headline), so the safe zone is wide and the stretch light: it has to
 * stay readable in every format, tall or wide.
 */
export const LENS_CARD: LensParams = {
  safeZone: 0.86,
  falloff: 0.5,
  distortion: 0.26,
  chroma: 0.05,
  blur: 0.02,
  radius: 0.1,
};

type Vec = readonly [number, number];

/** Exponent of the rim ramp. Larger falloff spreads the same curve wider. */
export function maskPower(falloff: number): number {
  return Math.min(1.8, Math.max(1, 1.55 - falloff * 0.7));
}

/** A bit stronger while the jump is fast, still present once the stars settle. */
export function lensForSpeed(speed: number): LensParams {
  const span = SPEED.jump - SPEED.cruise;
  const t = Math.min(1, Math.max(0, (speed - SPEED.cruise) / span));
  return {
    ...LENS_STRONG,
    distortion: LENS_STRONG.distortion * (0.84 + 0.16 * t),
    chroma: LENS_STRONG.chroma * (0.8 + 0.2 * t),
    blur: LENS_STRONG.blur * (0.75 + 0.25 * t),
  };
}

/**
 * The lens on a share card's preview: `intensity` from 0 (flat) to 1 (the card rim, LENS_CARD).
 * The safe zone and the corner radius stay, so the centre of the card is never touched.
 */
export function lensForCard(intensity: number): LensParams {
  const k = Math.min(1, Math.max(0, intensity));
  return {
    ...LENS_CARD,
    distortion: LENS_CARD.distortion * k,
    chroma: LENS_CARD.chroma * k,
    blur: LENS_CARD.blur * k,
  };
}

function sdRoundBox(px: number, py: number, bx: number, by: number, r: number) {
  const qx = Math.abs(px) - bx + r;
  const qy = Math.abs(py) - by + r;
  return (
    Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) +
    Math.min(Math.max(qx, qy), 0) -
    r
  );
}

/**
 * 0 inside the safe zone, 1 at the screen edge. The ramp is normalised to the
 * margin, so a wide monitor and a phone both reach full strength on the rim.
 */
export function edgeMask(uv: Vec, resolution: Vec, params: LensParams): number {
  const aspect = resolution[0] / Math.max(resolution[1], 1);
  const px = (uv[0] - 0.5) * aspect;
  const py = uv[1] - 0.5;
  const halfScreen: Vec = [aspect * 0.5, 0.5];
  const safe = sdRoundBox(
    px,
    py,
    halfScreen[0] * params.safeZone,
    halfScreen[1] * params.safeZone,
    params.radius,
  );
  if (safe <= 0) return 0;
  const screen = sdRoundBox(
    px,
    py,
    halfScreen[0],
    halfScreen[1],
    params.radius,
  );
  const span = Math.max(safe - screen, 1e-4);
  const t = Math.min(1, Math.max(0, safe / span));
  return t ** maskPower(params.falloff);
}

/** Sample closer to the centre as `mask` grows, which stretches the rim outward. */
export function warpUv(uv: Vec, amount: number, mask: number): Vec {
  const k = 1 - amount * mask * mask;
  return [0.5 + (uv[0] - 0.5) * k, 0.5 + (uv[1] - 0.5) * k];
}

/** Distortion used for one spectral tap. `t` is 0 (red, inward) to 1 (blue, outward). */
export function spectralAmount(distortion: number, chroma: number, t: number) {
  return Math.min(0.85, Math.max(0, distortion + (t - 0.5) * chroma));
}

/** Where the lens reads the scene for this pixel, before the spectral taps. */
export function presentedUv(uv: Vec, resolution: Vec, params: LensParams): Vec {
  return warpUv(uv, params.distortion, edgeMask(uv, resolution, params));
}
