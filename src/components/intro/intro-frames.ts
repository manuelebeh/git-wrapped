// Timing of the painted layers of the opening sequence (docs/design.md §9).
// The login and the title stay DOM so the safe zone is real text, not a resample.

import { INTRO } from "@/lib/design/warp";

const easeOut = cubicBezier(0, 0, 0.58, 1);
const easeEnter = cubicBezier(0.25, 0.9, 0.35, 1);
const easeRibbon = cubicBezier(0.2, 0.6, 0.35, 1);

export interface RibbonFrame {
  opacity: number;
  scaleX: number;
}

export interface IntroDecor {
  flashOpacity: number;
  ribbons: RibbonFrame[];
  orbOpacity: number;
  orbScale: number;
}

const RIBBON_COUNT = 5;

function during(elapsed: number, delay: number, duration: number) {
  return Math.min(1, Math.max(0, (elapsed - delay) / duration));
}

/** Flash, ribbons and the soft light, at `elapsed` ms from the start of the intro. */
export function introDecor(elapsed: number): IntroDecor {
  const e = Math.max(0, elapsed);
  const jump = INTRO.jump;
  const flashOpacity =
    e < jump ? 0 : 0.95 * (1 - easeOut(during(e, jump, 700)));
  const ribbons = Array.from({ length: RIBBON_COUNT }, (_, i) => {
    const delay = jump + i * 40;
    if (e < delay) return { opacity: 0, scaleX: 0 };
    const t = easeRibbon(during(e, delay, 900));
    return { opacity: 1 - t, scaleX: 1.2 * t };
  });
  const orbT = e < jump ? 0 : easeEnter(during(e, jump, 1400));
  return {
    flashOpacity,
    ribbons,
    orbOpacity: 0.45 * orbT,
    orbScale: 0.6 + 0.4 * orbT,
  };
}

function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const xAt = (t: number) => ((ax * t + bx) * t + cx) * t;
  const yAt = (t: number) => ((ay * t + by) * t + cy) * t;
  const dxAt = (t: number) => (3 * ax * t + 2 * bx) * t + cx;
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) {
      const dx = dxAt(t);
      if (Math.abs(dx) < 1e-6) break;
      t = Math.min(1, Math.max(0, t - (xAt(t) - x) / dx));
    }
    return yAt(t);
  };
}
