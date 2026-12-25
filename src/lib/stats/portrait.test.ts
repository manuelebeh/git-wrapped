import { describe, expect, it } from "vitest";
import { loadFixture } from "@/lib/github/__fixtures__";
import { computePortrait, estimateHours, timeTone } from "./portrait";

describe("estimateHours", () => {
  it("caps a heavy day at 12 hours and skips empty days", () => {
    expect(estimateHours([{ count: 0 }, { count: 2 }, { count: 80 }])).toBe(
      Math.round((2 * 22 + 12 * 60) / 60),
    );
  });
});

describe("timeTone", () => {
  it("lets a huge year ask about rewriting Google before the single status", () => {
    expect(timeTone(2000, 100)).toBe("google");
    expect(timeTone(100, 5000)).toBe("google");
  });

  it("calls a long year single, a short one quiet, and the middle steady", () => {
    expect(timeTone(700, 400)).toBe("bachelor");
    expect(timeTone(39, 20)).toBe("quiet");
    expect(timeTone(120, 200)).toBe("steady");
  });
});

describe("computePortrait", () => {
  it("names the busiest repository and the uncommon language", () => {
    const portrait = computePortrait(loadFixture("active-year").data);
    expect(portrait.longestProject?.nameWithOwner).toBe("fixture-user/repo-1");
    expect(portrait.uncommon.map((project) => project.language)).toContain(
      "Svelte",
    );
    expect(portrait.kinds.some((kind) => kind.id === "interface")).toBe(true);
    expect(portrait.estimatedHours).toBeGreaterThan(0);
    expect(portrait.firstRepository).toBeNull();
    expect(portrait.trophies).toEqual([]);
  });

  it("ignores Sunday-aligned calendar days outside the Wrapped period", () => {
    const base = loadFixture("active-year").data;
    const raw = {
      ...base,
      period: {
        from: "2025-01-01T00:00:00Z",
        to: "2025-12-31T23:59:59Z",
      },
      contributions: {
        ...base.contributions,
        contributionCalendar: {
          totalContributions: 2,
          weeks: [
            {
              contributionDays: [
                { date: "2024-12-29", contributionCount: 50, weekday: 0 },
                { date: "2024-12-30", contributionCount: 50, weekday: 1 },
                { date: "2024-12-31", contributionCount: 50, weekday: 2 },
                { date: "2025-01-01", contributionCount: 2, weekday: 3 },
                { date: "2026-01-01", contributionCount: 50, weekday: 4 },
                { date: "2026-01-02", contributionCount: 50, weekday: 5 },
              ],
            },
          ],
        },
      },
    };
    const portrait = computePortrait(raw);
    expect(portrait.estimatedHours).toBe(Math.round((2 * 22) / 60));
    expect(portrait.timeTone).toBe("quiet");
  });
});
