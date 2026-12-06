import { describe, expect, it } from "vitest";
import {
  advanceStar,
  brightness,
  createStars,
  INTRO,
  introSpeed,
  project,
  SPEED,
  trail,
} from "./warp";

const fixed = (value: number) => () => value;

describe("opening sequence (docs/design.md §9)", () => {
  it("builds up to the jump, then stops", () => {
    expect(introSpeed(0)).toBeCloseTo(SPEED.cruise);
    let last = 0;
    for (let t = 0; t <= INTRO.jump; t += 100) {
      expect(introSpeed(t)).toBeGreaterThanOrEqual(last);
      last = introSpeed(t);
    }
    expect(introSpeed(INTRO.jump)).toBeCloseTo(SPEED.jump);
    expect(introSpeed(INTRO.jump + 600)).toBeCloseTo(SPEED.cruise);
  });

  it("plays at least until the title has been read, and waits no longer than a cap", () => {
    expect(INTRO.minimum).toBeGreaterThan(INTRO.jump);
    expect(INTRO.maximum).toBeGreaterThan(INTRO.minimum);
  });

  it("creates stars inside the field with a valid tint", () => {
    const stars = createStars(50, 3, Math.random);
    expect(stars).toHaveLength(50);
    for (const star of stars) {
      expect(star.z).toBeGreaterThan(0);
      expect(star.z).toBeLessThanOrEqual(1);
      expect(star.tint).toBeGreaterThanOrEqual(0);
      expect(star.tint).toBeLessThan(3);
    }
  });

  it("moves a star closer, and restarts one that passed the viewer", () => {
    const star = { x: 0.2, y: 0.1, z: 0.5, tint: 0 };
    expect(advanceStar(star, 1, 0.1, fixed(0.5), 3).z).toBeLessThan(0.5);
    const passed = advanceStar({ ...star, z: 0.04 }, 4, 0.1, fixed(0.5), 3);
    expect(passed.z).toBe(1);
  });

  it("projects nearer stars farther from the centre, always finite", () => {
    const star = { x: 0.5, y: -0.5, z: 0.5, tint: 0 };
    const near = project({ ...star, z: 0.1 }, 100);
    const far = project(star, 100);
    expect(Math.hypot(near.x, near.y)).toBeGreaterThan(
      Math.hypot(far.x, far.y),
    );
    expect(Number.isFinite(near.x)).toBe(true);
  });

  it("stretches the tail with speed, up to a limit, and brightens with nearness", () => {
    expect(trail(SPEED.jump)).toBeGreaterThan(trail(SPEED.cruise));
    expect(trail(100)).toBeLessThanOrEqual(0.5);
    const star = { x: 0, y: 0, z: 0.9, tint: 0 };
    expect(brightness({ ...star, z: 0.1 })).toBeGreaterThan(brightness(star));
  });
});
