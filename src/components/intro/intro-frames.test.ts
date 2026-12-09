import { describe, expect, it } from "vitest";
import { INTRO } from "@/lib/design/warp";
import { introDecor } from "./intro-frames";

describe("intro decor timing", () => {
  it("holds the flash, the ribbons and the orb until the jump", () => {
    const frame = introDecor(INTRO.jump - 1);
    expect(frame.flashOpacity).toBe(0);
    expect(frame.orbOpacity).toBe(0);
    expect(frame.ribbons.every((ribbon) => ribbon.opacity === 0)).toBe(true);
  });

  it("flashes at the jump, then the light settles and the ribbons leave", () => {
    const jump = introDecor(INTRO.jump);
    expect(jump.flashOpacity).toBeCloseTo(0.95);
    expect(jump.ribbons[0]?.opacity).toBeCloseTo(1);
    expect(jump.ribbons[0]?.scaleX).toBeCloseTo(0);

    const flashed = introDecor(INTRO.jump + 700);
    expect(flashed.flashOpacity).toBeCloseTo(0);

    const swept = introDecor(INTRO.jump + 900);
    expect(swept.ribbons[0]?.opacity).toBeCloseTo(0);
    expect(swept.ribbons[0]?.scaleX).toBeCloseTo(1.2);
    expect(swept.ribbons[4]?.opacity).toBeGreaterThan(0);

    const settled = introDecor(INTRO.jump + 1400);
    expect(settled.orbOpacity).toBeCloseTo(0.45);
    expect(settled.orbScale).toBeCloseTo(1);
  });
});
