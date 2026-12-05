import { describe, expect, it } from "vitest";
import { loadFixture } from "@/lib/github/__fixtures__";
import type { RawGitHubData } from "@/lib/github/types";
import { computeTotals, previousYearDelta } from "./totals";

const active = loadFixture("active-year").data;
const current = loadFixture("current-year").data;
const empty = loadFixture("empty-year").data;

/** A fixture with chosen S-01 and previous total. */
function withTotals(
  base: RawGitHubData,
  total: number,
  previousTotal: number,
): RawGitHubData {
  return {
    ...base,
    previousTotal,
    contributions: {
      ...base.contributions,
      contributionCalendar: {
        ...base.contributions.contributionCalendar,
        totalContributions: total,
      },
    },
  };
}

describe("computeTotals", () => {
  const c = active.contributions;
  const totals = computeTotals(active);

  it("S-01: total contributions is the calendar total", () => {
    expect(totals.contributions).toBe(
      c.contributionCalendar.totalContributions,
    );
  });

  it("S-02: commits", () => {
    expect(totals.commits).toBe(c.totalCommitContributions);
  });

  it("S-03: pull requests", () => {
    expect(totals.pullRequests).toBe(c.totalPullRequestContributions);
  });

  it("S-04: issues", () => {
    expect(totals.issues).toBe(c.totalIssueContributions);
  });

  it("S-05: reviews", () => {
    expect(totals.reviews).toBe(c.totalPullRequestReviewContributions);
  });

  it("S-06: repositories created", () => {
    expect(totals.newRepositories).toBe(c.totalRepositoryContributions);
  });

  it("S-07: private contributions count", () => {
    expect(totals.restricted).toBe(c.restrictedContributionsCount);
  });

  it("counts the current year so far", () => {
    const t = computeTotals(current);
    expect(t.contributions).toBe(
      current.contributions.contributionCalendar.totalContributions,
    );
    expect(t.contributions).toBeGreaterThan(0);
  });

  it.each([
    ["active-year", active],
    ["current-year", current],
  ])(
    "reports private contributions (S-07 > 0) without adding them (%s)",
    (_name, raw) => {
      const t = computeTotals(raw);
      expect(t.restricted).toBeGreaterThan(0);
      expect(t.contributions).toBe(
        raw.contributions.contributionCalendar.totalContributions,
      );
    },
  );

  it("does not derive S-01 from the sum of S-02 to S-07", () => {
    // GitHub counts a few other contribution types: S-01 can exceed the sum.
    const raw = withTotals(active, 10_000, 0);
    const t = computeTotals(raw);
    const sum =
      t.commits +
      t.pullRequests +
      t.issues +
      t.reviews +
      t.newRepositories +
      t.restricted;
    expect(t.contributions).toBe(10_000);
    expect(t.contributions).not.toBe(sum);
  });

  it("returns zeros for an empty year", () => {
    expect(computeTotals(empty)).toEqual({
      contributions: 0,
      commits: 0,
      pullRequests: 0,
      issues: 0,
      reviews: 0,
      newRepositories: 0,
      restricted: 0,
    });
  });
});

describe("previousYearDelta", () => {
  it("S-08: is the change in % versus the previous year", () => {
    expect(previousYearDelta(withTotals(active, 150, 100))).toBe(50);
    expect(previousYearDelta(withTotals(active, 200, 100))).toBe(100);
    expect(previousYearDelta(withTotals(active, 100, 100))).toBe(0);
  });

  it("is null when the previous year is at 0", () => {
    expect(previousYearDelta(withTotals(active, 120, 0))).toBeNull();
    expect(previousYearDelta(empty)).toBeNull();
  });

  it("is negative when contributions dropped", () => {
    expect(previousYearDelta(withTotals(active, 40, 100))).toBe(-60);
    expect(previousYearDelta(withTotals(active, 0, 100))).toBe(-100);
  });

  it("rounds halves away from zero", () => {
    expect(previousYearDelta(withTotals(active, 7, 8))).toBe(-13); // -12.5
    expect(previousYearDelta(withTotals(active, 9, 8))).toBe(13); // 12.5
    expect(previousYearDelta(withTotals(active, 101, 300))).toBe(-66); // -66.33
  });

  it("is 0 for an empty year after an active one", () => {
    expect(previousYearDelta(withTotals(empty, 0, 0))).toBeNull();
    expect(previousYearDelta(withTotals(empty, 5, 5))).toBe(0);
  });

  it("matches the formula on the fixtures", () => {
    for (const raw of [active, current]) {
      const total = raw.contributions.contributionCalendar.totalContributions;
      if (raw.previousTotal === 0) {
        expect(previousYearDelta(raw)).toBeNull();
      } else {
        expect(previousYearDelta(raw)).toBe(
          Math.round(((total - raw.previousTotal) * 100) / raw.previousTotal),
        );
      }
    }
  });
});
