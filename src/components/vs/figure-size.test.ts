import { describe, expect, it } from "vitest";
import { figureSize } from "./VsMetricCard";

describe("figureSize", () => {
  it("follows the card's width, full size up to 6 characters", () => {
    expect(figureSize("5 604", "567")).toBe(
      "calc(clamp(1.6rem, 9cqi, 2.9rem) * 1.000)",
    );
  });

  it("shrinks both figures of a round past 6 characters", () => {
    expect(figureSize("3", "1 234 567")).toBe(
      "calc(clamp(1.6rem, 9cqi, 2.9rem) * 0.667)",
    );
  });
});
