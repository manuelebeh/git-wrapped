import { describe, expect, it } from "vitest";
import { type FixtureName, loadFixture } from "@/lib/github/__fixtures__";
import { activeDays, compareWrapped } from "./compare";
import { computeStats } from "./compute";
import type { WrappedStats } from "./types";

const stats = (name: FixtureName): WrappedStats =>
  computeStats(loadFixture(name).data, null);

function withCommits(base: WrappedStats, commits: number): WrappedStats {
  return { ...base, totals: { ...base.totals, commits } };
}

describe("compareWrapped", () => {
  it("counts four metrics and picks a winner for each", () => {
    const base = stats("active-year");
    const left = withCommits(base, 10);
    const right = withCommits(base, 999);
    const result = compareWrapped(left, right);
    expect(result.metrics.map((row) => row.id)).toEqual([
      "commits",
      "streak",
      "actionDays",
      "stars",
    ]);
    expect(result.metrics[0].winner).toBe("right");
    expect(result.rightWins).toBeGreaterThanOrEqual(1);
    expect(result.leftWins + result.rightWins).toBeLessThanOrEqual(4);
  });

  it("scores the rounds exactly and gives the match to the side with more", () => {
    const base = stats("active-year");
    const days = activeDays(base);
    const streak = base.rhythm.longestStreak?.days ?? 0;
    // Left wins commits and stars, right wins the streak, active days are level: 2-1.
    const left: WrappedStats = {
      ...withCommits(base, 50),
      topStars: 20,
      rhythm: {
        ...base.rhythm,
        longestStreak: base.rhythm.longestStreak && {
          ...base.rhythm.longestStreak,
          days: streak - 1,
        },
      },
    };
    const right: WrappedStats = { ...withCommits(base, 40), topStars: 5 };
    const result = compareWrapped(left, right);
    expect(result.metrics.map((row) => row.winner)).toEqual([
      "left",
      "right",
      "tie",
      "left",
    ]);
    expect(result.metrics[2]).toMatchObject({ left: days, right: days });
    expect([result.leftWins, result.rightWins, result.winner]).toEqual([
      2,
      1,
      "left",
    ]);
  });

  it("is a tie when the wins are equal, and never counts the info rows", () => {
    const base = stats("active-year");
    const result = compareWrapped(base, base);
    expect(result.leftWins).toBe(0);
    expect(result.rightWins).toBe(0);
    expect(result.winner).toBe("tie");
    expect(result.metrics.every((row) => row.leftShare === 0.5)).toBe(true);
  });

  it("takes the top repositories' stars and shares the bar by value", () => {
    const base = stats("active-year");
    const left = { ...base, topStars: 30 };
    const right = { ...base, topStars: 10 };
    const stars = compareWrapped(left, right).metrics.find(
      (row) => row.id === "stars",
    );
    expect(stars).toMatchObject({ left: 30, right: 10, winner: "left" });
    expect(stars?.leftShare).toBeCloseTo(0.75);
  });

  it("reads the busiest month and the top language of each side", () => {
    const base = stats("active-year");
    const result = compareWrapped(base, stats("empty-year"));
    expect(result.busiestMonth.left).toBe(base.rhythm.busiestMonth);
    expect(result.busiestMonth.right).toBeNull();
    expect(result.topLanguage.right).toBeNull();
  });

  it("counts active days from the calendar", () => {
    const base = stats("active-year");
    expect(activeDays(base)).toBe(
      base.rhythm.calendar.filter((day) => day.count > 0).length,
    );
  });
});
