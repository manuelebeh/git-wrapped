import { describe, expect, it } from "vitest";
import { displaySize, fitSize, heroSize } from "./fit";

const size = (value: string) => Number.parseInt(value, 10);

describe("fitSize", () => {
  it("never goes above the maximum", () => {
    expect(fitSize(1, 20, 0.5)).toBe("20cqw");
  });

  it("shrinks so the line stays inside the frame", () => {
    for (const characters of [3, 8, 15, 30]) {
      expect(
        size(fitSize(characters, 50, 0.7)) * 0.7 * characters,
      ).toBeLessThanOrEqual(88);
    }
  });
});

describe("heroSize and displaySize", () => {
  it("is half the frame width for a short number", () => {
    expect(heroSize(2)).toBe("50cqw");
  });

  it("fits a long number or name on one line", () => {
    expect(size(heroSize(6)) * 0.64 * 6).toBeLessThanOrEqual(88);
    expect(size(displaySize(20)) * 0.8 * 20).toBeLessThanOrEqual(88);
  });
});
