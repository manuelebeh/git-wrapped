import { describe, expect, it } from "vitest";
import { loadFixture } from "@/lib/github/__fixtures__";
import type { RawGitHubData } from "@/lib/github/types";
import { isInProgress, periodDayCount, periodDays, periodYear } from "./period";

function withPeriod(from: string, to: string, dates: string[]): RawGitHubData {
  const { data } = loadFixture("empty-year");
  return {
    ...data,
    period: { from, to },
    contributions: {
      ...data.contributions,
      contributionCalendar: {
        totalContributions: dates.length,
        weeks: [
          {
            contributionDays: dates.map((date) => ({
              date,
              contributionCount: 1,
            })),
          },
        ],
      },
    },
  };
}

describe("period", () => {
  it("keeps only the calendar days of the period, in date order", () => {
    const raw = withPeriod("2025-01-01T00:00:00Z", "2025-12-31T23:59:59Z", [
      "2025-01-02",
      "2024-12-29",
      "2025-01-01",
      "2026-01-01",
    ]);
    expect(periodDays(raw).map((day) => day.date)).toEqual([
      "2025-01-01",
      "2025-01-02",
    ]);
  });

  it("counts 365 or 366 days for a past year, and the days so far for the current year", () => {
    expect(
      periodDayCount(
        withPeriod("2025-01-01T00:00:00Z", "2025-12-31T23:59:59Z", []),
      ),
    ).toBe(365);
    expect(
      periodDayCount(
        withPeriod("2024-01-01T00:00:00Z", "2024-12-31T23:59:59Z", []),
      ),
    ).toBe(366);
    const current = withPeriod(
      "2026-01-01T00:00:00Z",
      "2026-03-15T08:00:00Z",
      [],
    );
    expect(periodDayCount(current)).toBe(74);
    expect(isInProgress(current)).toBe(true);
    expect(periodYear(current)).toBe(2026);
  });

  it("matches the recorded fixtures", () => {
    const { data } = loadFixture("active-year");
    expect(periodDays(data)).toHaveLength(365);
    expect(isInProgress(data)).toBe(false);
    const current = loadFixture("current-year").data;
    expect(periodDays(current)).toHaveLength(periodDayCount(current));
    expect(isInProgress(current)).toBe(true);
  });
});
