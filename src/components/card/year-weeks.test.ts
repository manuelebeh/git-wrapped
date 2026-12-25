import { describe, expect, it } from "vitest";
import { yearWeeks } from "./card-content";

describe("yearWeeks", () => {
  it("places partial or gapped calendar days on their actual ISO dates", () => {
    // 2025-01-01 is Wednesday (index 2 in a Monday-first week).
    const weeks = yearWeeks(2025, [
      { date: "2025-01-03", count: 5 },
      { date: "2025-01-05", count: 10 },
    ]);

    // Mon/Tue are outside the year; Wed/Thu/Sat are missing (-1); Fri (level 1) & Sun (level 2).
    expect(weeks[0]).toEqual([null, null, -1, -1, 1, -1, 2]);
    expect(weeks[1]).toEqual([-1, -1, -1, -1, -1, -1, -1]);
  });
});
