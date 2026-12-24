import { crc32, deflateSync } from "node:zlib";
import { COLOURS } from "@/lib/design/chapters";
import {
  edgeMask,
  LENS_STRONG,
  spectralAmount,
  warpUv,
} from "@/lib/design/edge-lens";
import type { SkyHue } from "@/lib/design/sky";

// The share card's background (docs/design.md §13): one of the story's skies (§5) seen through
// the edge lens of the opening sequence (§9). next/og runs no shader, so the picture is computed
// here, pixel by pixel, with the lens formulas of edge-lens.ts. Only this picture is distorted:
// the card draws its text on top of it, or under it (the story format, whose sky is `vivid`).

/** --sky-a (light), --sky-b (deep) and --sky-c (contrast) of each hue, as in globals.css. */
export const SKY_COLOURS: Record<SkyHue, readonly [string, string, string]> = {
  violet: ["#3b2bd9", "#12145a", "#ff4d9a"],
  blue: ["#2f6bff", "#0d1a5c", "#3ddc97"],
  magenta: ["#b43dff", "#2e0b52", "#ff7a3d"],
  teal: ["#1fb8d6", "#0a2747", "#7b6bff"],
  ember: ["#ff6b3d", "#3d0f2e", "#8a5cff"],
};

type Rgb = [number, number, number];

function rgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

/** Math.hypot, much faster in a loop that runs millions of times. */
const length = (dx: number, dy: number) => Math.sqrt(dx * dx + dy * dy);

/** 1 at the centre of a soft round light, 0 from `radius` on. */
function glow(dx: number, dy: number, radius: number): number {
  const t = clamp(1 - length(dx, dy) / radius);
  return t * t * (3 - 2 * t);
}

/** A thin bright ring every `gap`, so the lens has lines to bend. */
function rings(distance: number, gap: number): number {
  const phase = distance / gap - Math.floor(distance / gap);
  return clamp(1 - Math.abs(phase - 0.5) * 7) ** 2;
}

const GROUND = rgb(COLOURS.ground);

const lit = (tone: Rgb) => tone.map((c) => c + (255 - c) * 0.35) as Rgb;

/** A hue's colours, ready for the pixel loop. */
function palette(hue: SkyHue) {
  const [light, deep, contrast] = SKY_COLOURS[hue].map(rgb) as [Rgb, Rgb, Rgb];
  return {
    light,
    deep,
    contrast,
    litLight: lit(light),
    litContrast: lit(contrast),
  };
}

/**
 * The colour of the undistorted sky at (u, v), both 0 to 1. `aspect` is width over height.
 * `vivid` is for a sky no text is written on: brighter, with no calm middle.
 */
function sky(
  u: number,
  v: number,
  aspect: number,
  tones: ReturnType<typeof palette>,
  vivid: boolean,
): Rgb {
  const { light, deep, contrast, litLight, litContrast } = tones;
  const colour: Rgb = [...GROUND];
  const paint = (with_: Rgb, amount: number) => {
    const a = clamp(amount);
    for (let i = 0; i < 3; i++) colour[i] += (with_[i] - colour[i]) * a;
  };
  // Distances are in frame heights or widths, whichever is smaller: round lights stay round.
  const x = u * Math.max(aspect, 1);
  const y = v / Math.min(aspect, 1);
  const width = Math.max(aspect, 1);
  const height = 1 / Math.min(aspect, 1);

  const lift = vivid ? 1.3 : 1;
  paint(
    deep,
    (0.9 * clamp(1 - v / 0.6) + 0.75 * clamp((v - 0.55) / 0.45)) / lift ** 2,
  );
  if (vivid) paint(light, 0.45);
  paint(light, 0.9 * lift * glow(x - width * 0.1, y - height * 0.02, 0.85));
  paint(contrast, 0.85 * lift * glow(x - width * 1.02, y - height * 0.22, 0.8));
  paint(light, 0.7 * lift * glow(x - width * 0.95, y - height * 0.95, 0.75));
  paint(contrast, 0.65 * lift * glow(x - width * 0.05, y - height * 0.86, 0.6));

  // Arcs falling from the top and a planet horizon rising from the bottom, as on the skies.
  // Lit towards white, and reaching the sides: the lens shows on the lines it bends.
  const above = length(x - width / 2, y + 0.3);
  paint(
    litLight,
    0.8 * lift * rings(above, 0.13) * clamp(1 - (above - 0.55) / 0.85),
  );
  const below = length(x - width / 2, y - height - 0.5);
  paint(
    litContrast,
    0.75 * lift * rings(below, 0.12) * clamp(1 - (below - 0.6) / 0.75),
  );

  // Under text, the middle stays dark (§1).
  if (!vivid) {
    const calm = glow((u - 0.5) * 1.25, (v - 0.5) * 1.1, 0.9);
    paint(GROUND, 0.75 * calm);
  }
  return colour;
}

const TAPS = 10;

/** Weights of the spectral taps: red first, blue last (as in the lens shader). */
const WEIGHTS = Array.from({ length: TAPS }, (_, i) => {
  const t = i / (TAPS - 1);
  const smooth = (from: number, to: number, value: number) => {
    const k = clamp((value - from) / (to - from));
    return k * k * (3 - 2 * k);
  };
  return {
    t,
    weight: [
      smooth(0, 0.55, 1 - t) ** 2,
      (1 - Math.abs(t - 0.5) * 2) ** 2,
      smooth(0.45, 1, t) ** 2,
    ] as const,
  };
});

/** Rows drawn between two pauses. */
const BAND = 16;

/** Draws the sky seen through the lens into RGB bytes, pausing every `BAND` rows. */
function* draw(
  hue: SkyHue,
  width: number,
  height: number,
  vivid: boolean,
): Generator<undefined, Uint8Array> {
  const aspect = width / height;
  const tones = palette(hue);
  const size = [width, height] as const;
  const { distortion, chroma, blur } = LENS_STRONG;
  const pixels = new Uint8Array(width * height * 3);
  for (let row = 0; row < height; row++) {
    if (row > 0 && row % BAND === 0) yield;
    for (let column = 0; column < width; column++) {
      const u = (column + 0.5) / width;
      const v = (row + 0.5) / height;
      const mask = edgeMask([u, v], size, LENS_STRONG);
      let colour: Rgb;
      if (mask <= 0.0008) {
        colour = sky(u, v, aspect, tones, vivid);
      } else {
        const reach = length(u - 0.5, v - 0.5);
        const sum: Rgb = [0, 0, 0];
        const total: Rgb = [0, 0, 0];
        for (const { t, weight } of WEIGHTS) {
          const amount = spectralAmount(distortion, chroma, t);
          const [x, y] = warpUv([u, v], amount, mask);
          const streak = (t * blur * mask * mask) / reach;
          const tap = sky(
            x - (u - 0.5) * streak,
            y - (v - 0.5) * streak,
            aspect,
            tones,
            vivid,
          );
          for (let i = 0; i < 3; i++) {
            sum[i] += tap[i] * weight[i];
            total[i] += weight[i];
          }
        }
        colour = [sum[0] / total[0], sum[1] / total[1], sum[2] / total[2]];
      }
      // A fixed one-step dither, so the soft gradients do not band.
      const dither = ((column * 3 + row * 5) % 8) / 8 - 0.5;
      const at = (row * width + column) * 3;
      for (let i = 0; i < 3; i++) {
        pixels[at + i] = Math.min(255, Math.max(0, colour[i] + dither + 0.5));
      }
    }
  }
  return pixels;
}

/** The background as RGB bytes of a `width` × `height` picture, drawn in one go. */
export function backgroundPixels(
  hue: SkyHue,
  width: number,
  height: number,
  vivid = false,
): Uint8Array {
  const drawing = draw(hue, width, height, vivid);
  let step = drawing.next();
  while (!step.done) step = drawing.next();
  return step.value;
}

/**
 * The same, letting the server answer other requests between two bands of rows: production is
 * one Node process (ADR-0012), and a story's background takes seconds of computation.
 */
async function backgroundPixelsInTurns(
  hue: SkyHue,
  width: number,
  height: number,
  vivid: boolean,
): Promise<Uint8Array> {
  const drawing = draw(hue, width, height, vivid);
  let step = drawing.next();
  while (!step.done) {
    await new Promise((resume) => setImmediate(resume));
    step = drawing.next();
  }
  return step.value;
}

function chunk(type: string, data: Uint8Array): Buffer {
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

/** RGB bytes as a PNG file, each row filtered against the one above. */
function png(pixels: Uint8Array, width: number, height: number): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  const line = width * 3;
  const rows = Buffer.alloc((line + 1) * height);
  for (let row = 0; row < height; row++) {
    const at = row * (line + 1);
    rows[at] = 2;
    for (let i = 0; i < line; i++) {
      const above = row ? pixels[(row - 1) * line + i] : 0;
      rows[at + 1 + i] = pixels[row * line + i] - above;
    }
  }
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const cache = new Map<string, Promise<string>>();

/**
 * The background of a card as a data URL, computed once per hue and size. Drawn at half the
 * card's size: it is soft light, and the card stretches it back.
 */
export function cardBackground(
  hue: SkyHue,
  card: { width: number; height: number; vivid?: boolean },
): Promise<string> {
  const width = card.width / 2;
  const height = card.height / 2;
  const vivid = card.vivid ?? false;
  const key = `${hue} ${width}x${height} ${vivid}`;
  let url = cache.get(key);
  if (!url) {
    url = backgroundPixelsInTurns(hue, width, height, vivid).then(
      (pixels) =>
        `data:image/png;base64,${png(pixels, width, height).toString("base64")}`,
    );
    cache.set(key, url);
    // A failure is not kept: the next card tries again.
    url.catch(() => cache.delete(key));
  }
  return url;
}
