import { describe, expect, it } from "vitest";
import { loadFixture } from "@/lib/github/__fixtures__";
import { computeStats, computeStatsWithSample } from "./compute";

describe("computeStats", () => {
  it("assembles the stats of a past year with the commit sample", () => {
    const { data, commitDates } = loadFixture("active-year");
    const stats = computeStats(data, commitDates);
    expect(stats.username).toBe(data.login);
    expect(stats.name).toBe(data.name);
    expect(stats.avatarUrl).toBe(data.avatarUrl);
    expect(stats.year).toBe(Number(data.period.from.slice(0, 4)));
    expect(stats.inProgress).toBe(false);
    expect(stats.totals.contributions).toBe(
      data.contributions.contributionCalendar.totalContributions,
    );
    expect(stats.previousYearDelta).not.toBeNull();
    expect(stats.rhythm.calendar.length).toBeGreaterThanOrEqual(365);
    // The sample holds 28 commits: below the 30 needed for the hour profile.
    expect(stats.rhythm.hours).toBeNull();
    expect(stats.languages.top.length).toBeGreaterThan(0);
    expect(stats.topRepositories.length).toBeGreaterThan(0);
    expect(stats.persona).not.toBeNull();
    expect(stats.persona?.id).toBe("comeback");
  });

  it("builds the hour profile from the commit sample, and skips it without", () => {
    const { data, commitDates } = loadFixture("current-year");
    const withSample = computeStats(data, commitDates);
    expect(withSample.rhythm.hours).not.toBeNull();
    const without = computeStats(data, null);
    expect(without.rhythm.hours).toBeNull();
    expect(without.persona?.id).not.toBe("night-owl");
    expect(without.persona?.id).not.toBe("early-bird");
  });

  it("flags the current year as in progress", () => {
    const { data, commitDates } = loadFixture("current-year");
    const stats = computeStats(data, commitDates);
    expect(stats.inProgress).toBe(true);
    expect(stats.persona?.id).toBe("comeback");
    expect(stats.rhythm.calendar.length).toBeLessThan(365);
  });

  it("gives the minimalist to a quiet year", () => {
    const { data, commitDates } = loadFixture("quiet-year");
    const stats = computeStats(data, commitDates);
    expect(stats.totals.contributions).toBeLessThan(50);
    expect(stats.persona).toEqual({
      id: "minimalist",
      value: stats.totals.contributions,
    });
  });

  it("gives no persona to an empty year", () => {
    const { data, commitDates } = loadFixture("empty-year");
    const stats = computeStats(data, commitDates);
    expect(stats.totals.contributions).toBe(0);
    expect(stats.persona).toBeNull();
    expect(stats.rhythm.longestStreak).toBeNull();
  });
});

describe("computeStatsWithSample", () => {
  const { data, commitDates } = loadFixture("current-year");

  it("uses the sample when it arrived", () => {
    expect(computeStatsWithSample(data, { status: "ok", commitDates })).toEqual(
      computeStats(data, commitDates),
    );
    expect(
      computeStatsWithSample(data, { status: "ok", commitDates }).rhythm.hours,
    ).not.toBeNull();
  });

  it("gives the stats without hours when the sample failed", () => {
    for (const sample of [
      { status: "error" } as const,
      { status: "rate-limited", resetAt: "2026-01-01T00:00:00Z" } as const,
    ]) {
      const stats = computeStatsWithSample(data, sample);
      expect(stats).toEqual(computeStats(data, null));
      expect(stats.rhythm.hours).toBeNull();
    }
  });
});
