import { describe, expect, it } from "vitest";
import { heroSize } from "./primitives";

describe("heroSize", () => {
  it("is half the frame width for short numbers", () => {
    expect(heroSize(1)).toBe("50cqw");
    expect(heroSize(2)).toBe("50cqw");
  });

  it("shrinks so longer numbers stay inside the frame", () => {
    for (const characters of [3, 5, 6, 9]) {
      const size = Number.parseInt(heroSize(characters), 10);
      expect(size * 0.64 * characters).toBeLessThanOrEqual(88);
    }
  });
});
