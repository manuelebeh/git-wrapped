import { describe, expect, it } from "vitest";
import { loadFixture } from "@/lib/github/__fixtures__";
import type { RawGitHubData } from "@/lib/github/types";
import { computeRhythm, hourProfile, longestStreak } from "./rhythm";

const DAY_MS = 86_400_000;

function datesBetween(from: string, to: string): string[] {
  const dates: string[] = [];
  for (let t = Date.parse(from); t <= Date.parse(to); t += DAY_MS) {
    dates.push(new Date(t).toISOString().slice(0, 10));
  }
  return dates;
}

/** A period whose calendar holds the given days (`extra` may be outside the period); other days count 0. */
function withDays(
  from: string,
  to: string,
  counts: Record<string, number>,
  extra: { date: string; contributionCount: number }[] = [],
): RawGitHubData {
  const { data } = loadFixture("empty-year");
  const days = datesBetween(from, to).map((date) => ({
    date,
    contributionCount: counts[date] ?? 0,
  }));
  const all = [...days, ...extra].sort((a, b) => a.date.localeCompare(b.date));
  return {
    ...data,
    period: { from: `${from}T00:00:00Z`, to: `${to}T23:59:59Z` },
    contributions: {
      ...data.contributions,
      contributionCalendar: {
        totalContributions: all.reduce((s, d) => s + d.contributionCount, 0),
        weeks: [{ contributionDays: all }],
      },
    },
  };
}

const year2025 = (counts: Record<string, number>) =>
  withDays("2025-01-01", "2025-12-31", counts);

const run = (dates: string[]) =>
  dates.map((date) => ({ date, contributionCount: 1 }));

describe("computeRhythm S-09, S-11", () => {
  it("lists every day of the period with its count", () => {
    const { calendar, daysOff } = computeRhythm(
      year2025({ "2025-03-04": 5 }),
      null,
    );
    expect(calendar).toHaveLength(365);
    expect(calendar[0]).toEqual({ date: "2025-01-01", count: 0 });
    expect(calendar.find((d) => d.date === "2025-03-04")?.count).toBe(5);
    expect(daysOff).toBe(364);
  });

  it("handles a leap year", () => {
    const raw = withDays("2024-01-01", "2024-12-31", { "2024-02-29": 2 });
    const { calendar, daysOff, busiestMonth } = computeRhythm(raw, null);
    expect(calendar).toHaveLength(366);
    expect(calendar.some((d) => d.date === "2024-02-29")).toBe(true);
    expect(daysOff).toBe(365);
    expect(busiestMonth).toBe(1);
  });

  it("covers the days so far for the current year", () => {
    const { data, commitDates } = loadFixture("current-year");
    const rhythm = computeRhythm(data, commitDates);
    expect(rhythm.calendar[0].date).toBe("2026-01-01");
    expect(rhythm.calendar.at(-1)?.date).toBe("2026-12-05");
    expect(rhythm.calendar).toHaveLength(339);
    expect(rhythm.hours).toHaveLength(24);
  });

  it("starts at January 1 and ends at December 31 for a past year", () => {
    const { data } = loadFixture("active-year");
    const { calendar } = computeRhythm(data, null);
    expect(calendar[0].date).toBe("2025-01-01");
    expect(calendar.at(-1)?.date).toBe("2025-12-31");
  });
});

describe("empty year", () => {
  it("has null stats and every day off", () => {
    const { data, commitDates } = loadFixture("empty-year");
    const rhythm = computeRhythm(data, commitDates);
    expect(rhythm.longestStreak).toBeNull();
    expect(rhythm.busiestMonth).toBeNull();
    expect(rhythm.busiestWeekday).toBeNull();
    expect(rhythm.weekendShare).toBeNull();
    expect(rhythm.hours).toBeNull();
    expect(rhythm.daysOff).toBe(rhythm.calendar.length);
    expect(rhythm.calendar).toHaveLength(366);
  });
});

describe("longestStreak S-10", () => {
  it("finds the longest run", () => {
    expect(
      longestStreak(
        run([
          "2025-01-01",
          "2025-01-02",
          "2025-01-04",
          "2025-01-05",
          "2025-01-06",
        ]),
      ),
    ).toEqual({ days: 3, start: "2025-01-04", end: "2025-01-06" });
  });

  it("keeps the earliest run on ties", () => {
    expect(
      longestStreak(
        run(["2025-02-01", "2025-02-02", "2025-02-10", "2025-02-11"]),
      ),
    ).toEqual({ days: 2, start: "2025-02-01", end: "2025-02-02" });
  });

  it("breaks the run on a day with 0 contributions", () => {
    const days = [
      { date: "2025-01-01", contributionCount: 1 },
      { date: "2025-01-02", contributionCount: 0 },
      { date: "2025-01-03", contributionCount: 1 },
    ];
    expect(longestStreak(days)).toEqual({
      days: 1,
      start: "2025-01-01",
      end: "2025-01-01",
    });
  });

  it("is null without any contribution", () => {
    expect(longestStreak([])).toBeNull();
    expect(
      longestStreak([{ date: "2025-01-01", contributionCount: 0 }]),
    ).toBeNull();
  });

  it("touches the first and last day of the period without extending outside", () => {
    const counts: Record<string, number> = {};
    for (const date of datesBetween("2025-01-01", "2025-12-31")) {
      counts[date] = 1;
    }
    // Calendar days just outside the period also contribute: they must be ignored.
    const raw = withDays(
      "2025-01-01",
      "2025-12-31",
      counts,
      run(["2024-12-30", "2024-12-31", "2026-01-01"]),
    );
    expect(computeRhythm(raw, null).longestStreak).toEqual({
      days: 365,
      start: "2025-01-01",
      end: "2025-12-31",
    });
  });

  it("handles a run that starts on the first day of the period", () => {
    const raw = withDays(
      "2025-01-01",
      "2025-12-31",
      { "2025-01-01": 1, "2025-01-02": 1, "2025-06-01": 1 },
      run(["2024-12-31"]),
    );
    expect(computeRhythm(raw, null).longestStreak).toEqual({
      days: 2,
      start: "2025-01-01",
      end: "2025-01-02",
    });
  });
});

describe("busiest month S-12", () => {
  it("picks the month with the most contributions (0 = January)", () => {
    const rhythm = computeRhythm(
      year2025({ "2025-01-10": 1, "2025-07-01": 2, "2025-07-02": 3 }),
      null,
    );
    expect(rhythm.busiestMonth).toBe(6);
  });

  it("keeps the earliest month on ties", () => {
    const rhythm = computeRhythm(
      year2025({ "2025-09-01": 4, "2025-03-15": 4, "2025-12-31": 4 }),
      null,
    );
    expect(rhythm.busiestMonth).toBe(2);
  });
});

describe("busiest weekday S-13", () => {
  it("uses 0 = Sunday … 6 = Saturday", () => {
    // 2025-03-02 is a Sunday, 2025-03-08 a Saturday, 2025-03-05 a Wednesday.
    expect(
      computeRhythm(year2025({ "2025-03-02": 9 }), null).busiestWeekday,
    ).toBe(0);
    expect(
      computeRhythm(year2025({ "2025-03-08": 9 }), null).busiestWeekday,
    ).toBe(6);
    expect(
      computeRhythm(year2025({ "2025-03-05": 9 }), null).busiestWeekday,
    ).toBe(3);
  });

  it("sums over the period", () => {
    const rhythm = computeRhythm(
      year2025({ "2025-03-03": 5, "2025-03-04": 3, "2025-03-11": 3 }),
      null,
    );
    expect(rhythm.busiestWeekday).toBe(2); // Tuesdays: 6 > Monday: 5
  });

  it("ties go to the first in Monday → Sunday order", () => {
    // Sunday, Saturday and Wednesday tie: Wednesday comes first.
    expect(
      computeRhythm(
        year2025({ "2025-03-02": 2, "2025-03-08": 2, "2025-03-05": 2 }),
        null,
      ).busiestWeekday,
    ).toBe(3);
    // Sunday and Monday tie: Monday first.
    expect(
      computeRhythm(year2025({ "2025-03-02": 2, "2025-03-03": 2 }), null)
        .busiestWeekday,
    ).toBe(1);
    // Saturday and Sunday tie: Saturday first.
    expect(
      computeRhythm(year2025({ "2025-03-02": 2, "2025-03-08": 2 }), null)
        .busiestWeekday,
    ).toBe(6);
  });
});

describe("weekend share S-14", () => {
  it("divides weekend contributions by all contributions", () => {
    const rhythm = computeRhythm(
      year2025({ "2025-03-01": 1, "2025-03-02": 2, "2025-03-03": 5 }),
      null,
    );
    expect(rhythm.weekendShare).toBeCloseTo(3 / 8);
  });

  it("is 0 without weekend contribution and 1 with only weekends", () => {
    expect(
      computeRhythm(year2025({ "2025-03-03": 5 }), null).weekendShare,
    ).toBe(0);
    expect(
      computeRhythm(year2025({ "2025-03-08": 5 }), null).weekendShare,
    ).toBe(1);
  });
});

describe("hourProfile S-15", () => {
  const at = (iso: string, n: number) => new Array<string>(n).fill(iso);

  it("is null without sample or below 30 commits", () => {
    expect(hourProfile(null)).toBeNull();
    expect(hourProfile(at("2025-03-01T10:00:00Z", 29))).toBeNull();
  });

  it("has 24 buckets at exactly 30 commits", () => {
    const hours = hourProfile(at("2025-03-01T10:15:00Z", 30));
    expect(hours).toHaveLength(24);
    expect(hours?.[10]).toBe(30);
    expect(hours?.reduce((a, b) => a + b, 0)).toBe(30);
  });

  it("reads the local hour written in the string, not the UTC hour", () => {
    // The same UTC instant, 14:10Z, written with three offsets.
    const hours = hourProfile([
      ...at("2025-03-01T23:10:00+09:00", 10),
      ...at("2025-03-01T14:10:00Z", 10),
      ...at("2025-03-01T09:10:00-05:00", 10),
    ]);
    expect(hours?.[23]).toBe(10);
    expect(hours?.[14]).toBe(10);
    expect(hours?.[9]).toBe(10);
    expect(hours?.[0]).toBe(0);
  });

  it("is wired into computeRhythm", () => {
    const raw = year2025({ "2025-03-03": 1 });
    expect(
      computeRhythm(raw, at("2025-03-03T00:30:00+01:00", 30)).hours?.[0],
    ).toBe(30);
    expect(
      computeRhythm(raw, at("2025-03-03T00:30:00+01:00", 3)).hours,
    ).toBeNull();
  });
});
