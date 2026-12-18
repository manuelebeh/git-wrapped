import { describe, expect, it } from "vitest";
import {
  edgeMask,
  LENS_CARD,
  LENS_STRONG,
  lensForCard,
  lensForSpeed,
  presentedUv,
  spectralAmount,
  warpUv,
} from "./edge-lens";
import { SPEED } from "./warp";

const wide: [number, number] = [1920, 1080];
const phone: [number, number] = [390, 844];

describe("edge lens", () => {
  it("leaves the centre identical, including with distortion applied", () => {
    for (const resolution of [wide, phone]) {
      for (const uv of [
        [0.5, 0.5],
        [0.4, 0.5],
        [0.6, 0.5],
        [0.5, 0.4],
        [0.5, 0.6],
      ] as const) {
        expect(edgeMask(uv, resolution, LENS_STRONG)).toBe(0);
        expect(presentedUv(uv, resolution, LENS_STRONG)).toEqual([...uv]);
      }
    }
  });

  it("reaches full strength on every edge and pulls those pixels inward", () => {
    for (const resolution of [wide, phone]) {
      for (const uv of [
        [0, 0.5],
        [1, 0.5],
        [0.5, 0],
        [0.5, 1],
      ] as const) {
        const mask = edgeMask(uv, resolution, LENS_STRONG);
        expect(mask).toBeGreaterThan(0.98);
        const warped = warpUv(uv, LENS_STRONG.distortion, mask);
        const towardCenter =
          Math.abs(warped[0] - 0.5) + Math.abs(warped[1] - 0.5);
        const fromCenter = Math.abs(uv[0] - 0.5) + Math.abs(uv[1] - 0.5);
        expect(towardCenter).toBeLessThan(fromCenter);
      }
    }
  });

  it("grows smoothly toward the rim and never samples outside for a positive amount", () => {
    let previous = 0;
    for (let x = 0.5; x <= 1; x += 0.02) {
      const mask = edgeMask([x, 0.5], wide, LENS_STRONG);
      expect(mask).toBeGreaterThanOrEqual(previous - 1e-6);
      previous = mask;
      const warped = presentedUv([x, 0.5], wide, LENS_STRONG);
      expect(warped[0]).toBeGreaterThanOrEqual(0.5);
      expect(warped[0]).toBeLessThanOrEqual(x + 1e-6);
    }
  });

  it("puts blue farther out than red, and does nothing when the amount is zero", () => {
    const blue = spectralAmount(0.5, 0.08, 1);
    const red = spectralAmount(0.5, 0.08, 0);
    expect(blue).toBeGreaterThan(red);
    expect(warpUv([1, 0.5], blue, 1)[0]).toBeLessThan(
      warpUv([1, 0.5], red, 1)[0],
    );
    expect(warpUv([0.2, 0.8], 0, 1)).toEqual([0.2, 0.8]);
  });

  it("strengthens with the jump and stays active at cruise", () => {
    const cruise = lensForSpeed(SPEED.cruise);
    const jump = lensForSpeed(SPEED.jump);
    expect(jump.distortion).toBeGreaterThan(cruise.distortion);
    expect(jump.chroma).toBeGreaterThan(cruise.chroma);
    expect(cruise.distortion).toBeGreaterThan(0.4);
    expect(lensForSpeed(SPEED.jump).safeZone).toBe(LENS_STRONG.safeZone);
  });

  it("scales the card lens from flat to the card rim and keeps the centre", () => {
    expect(lensForCard(1)).toEqual(LENS_CARD);
    const flat = lensForCard(0);
    expect(flat.distortion).toBe(0);
    expect(flat.chroma).toBe(0);
    expect(flat.blur).toBe(0);
    expect(lensForCard(0.5).distortion).toBeCloseTo(LENS_CARD.distortion / 2);
    expect(lensForCard(2)).toEqual(LENS_CARD);
    expect(lensForCard(-1).distortion).toBe(0);
    expect(lensForCard(0.3).safeZone).toBe(LENS_CARD.safeZone);
  });

  it("keeps the card lens gentler than the opening's, so card text stays readable", () => {
    expect(LENS_CARD.safeZone).toBeGreaterThan(LENS_STRONG.safeZone);
    expect(LENS_CARD.distortion).toBeLessThan(LENS_STRONG.distortion / 2);
    expect(LENS_CARD.chroma).toBeLessThan(LENS_STRONG.chroma);
  });
});
