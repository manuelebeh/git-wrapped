import type { Vector2 } from "three";
import { describe, expect, it } from "vitest";
import { appearAt, blurAt, monoAt, poseAt, SETTLED } from "./logo-motion";
import { LOGO_BOOKMARK, LOGO_DISC } from "./logo-paths";
import { LOGO_UNITS, LOGO_UNITS_HIGH, logoShape } from "./logo-shape";

describe("3D logo", () => {
  it("has the outline of the flat mark", () => {
    const points: Vector2[] = [LOGO_DISC, LOGO_BOOKMARK].flatMap((path) =>
      logoShape(path).getPoints(64),
    );
    const xs = points.map((point) => point.x);
    const ys = points.map((point) => point.y);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(LOGO_UNITS, 2);
    expect(Math.max(...ys) - Math.min(...ys)).toBeCloseTo(LOGO_UNITS_HIGH, 2);
  });

  it("starts unseen, behind, blurred and in its colours", () => {
    expect(appearAt(0)).toBe(0);
    expect(blurAt(0)).toBeGreaterThan(10);
    expect(poseAt(0).z).toBeLessThan(0);
    expect(monoAt(0)).toBe(0);
  });

  it("barely deforms and never bounces", () => {
    for (let time = 0; time <= SETTLED; time += 0.01) {
      const { sx, sy, y } = poseAt(time);
      expect(Math.abs(sx - 1)).toBeLessThan(0.021);
      expect(Math.abs(sy - 1)).toBeLessThan(0.021);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(poseAt(time + 0.01).y).toBeLessThanOrEqual(y);
    }
  });

  it("ends facing front, at rest, in white and grey", () => {
    expect(poseAt(SETTLED)).toEqual({ y: 0, z: 0, sx: 1, sy: 1, turn: 0 });
    expect(poseAt(SETTLED + 5)).toEqual(poseAt(SETTLED));
    expect(monoAt(SETTLED)).toBe(1);
    expect(blurAt(SETTLED)).toBe(0);
  });
});
