import { describe, expect, it } from "vitest";
import { loadFixture } from "@/lib/github/__fixtures__";
import type {
  RawGitHubData,
  RawRepositoryContribution,
} from "@/lib/github/types";
import { personaSignals } from "./signals";

function repository(
  name: string,
  commits: number,
  language: string | null,
): RawRepositoryContribution {
  return {
    contributions: { totalCount: commits },
    repository: {
      nameWithOwner: name,
      url: `https://github.com/${name}`,
      isPrivate: false,
      primaryLanguage: language ? { name: language, color: null } : null,
    },
  };
}

/** The empty-year fixture with other repositories and calendar days (2025). */
function build(
  repositories: RawRepositoryContribution[],
  days: Record<string, number> = {},
): RawGitHubData {
  const { data } = loadFixture("empty-year");
  const calendar = Object.entries(days).map(([date, contributionCount]) => ({
    date,
    contributionCount,
  }));
  return {
    ...data,
    period: { from: "2025-01-01T00:00:00Z", to: "2025-12-31T23:59:59Z" },
    contributions: {
      ...data.contributions,
      contributionCalendar: {
        totalContributions: calendar.reduce(
          (sum, day) => sum + day.contributionCount,
          0,
        ),
        weeks: [{ contributionDays: calendar }],
      },
      commitContributionsByRepository: repositories,
    },
  };
}

const at = (hour: number, count: number) =>
  Array.from(
    { length: count },
    () => `2025-03-04T${String(hour).padStart(2, "0")}:15:00+01:00`,
  );

describe("personaSignals", () => {
  it("computes the night and morning shares from the hour profile", () => {
    const dates = [
      ...at(22, 5),
      ...at(3, 5),
      ...at(4, 5), // 04:00 is neither night nor morning
      ...at(5, 3),
      ...at(8, 2),
      ...at(9, 10), // 09:00 is neither
    ];
    const result = personaSignals(build([]), dates);
    expect(result.nightShare).toBeCloseTo(10 / 30);
    expect(result.morningShare).toBeCloseTo(5 / 30);
  });

  it("counts hours 23, 0, 1 and 2 as night and 6 and 7 as morning", () => {
    const dates = [
      ...at(23, 1),
      ...at(0, 1),
      ...at(1, 1),
      ...at(2, 1),
      ...at(6, 1),
      ...at(7, 1),
      ...at(12, 24),
    ];
    const result = personaSignals(build([]), dates);
    expect(result.nightShare).toBeCloseTo(4 / 30);
    expect(result.morningShare).toBeCloseTo(2 / 30);
  });

  it("leaves both shares null without hour profile", () => {
    for (const dates of [null, at(22, 29)]) {
      const result = personaSignals(build([]), dates);
      expect(result.nightShare).toBeNull();
      expect(result.morningShare).toBeNull();
    }
  });

  it("computes the busiest month share, 0 without contribution", () => {
    const raw = build([], {
      "2025-02-10": 6,
      "2025-02-11": 4,
      "2025-05-01": 5,
      "2025-06-01": 5,
    });
    expect(personaSignals(raw, null).busiestMonthShare).toBeCloseTo(10 / 20);
    expect(personaSignals(build([]), null).busiestMonthShare).toBe(0);
  });

  it("counts the active days and the days of the period", () => {
    const raw = build([], {
      "2025-01-01": 1,
      "2025-01-02": 0,
      "2025-01-03": 4,
    });
    const result = personaSignals(raw, null);
    expect(result.activeDays).toBe(2);
    expect(result.periodDays).toBe(365);
  });

  it("reads the streak and the weekend share, 0 without contribution", () => {
    // 2025-01-04 is a Saturday.
    const raw = build([], {
      "2025-01-03": 1,
      "2025-01-04": 1,
      "2025-01-05": 1,
      "2025-01-06": 1,
    });
    const result = personaSignals(raw, null);
    expect(result.longestStreakDays).toBe(4);
    expect(result.weekendShare).toBeCloseTo(0.5);
    const none = personaSignals(build([]), null);
    expect(none.longestStreakDays).toBe(0);
    expect(none.weekendShare).toBe(0);
  });

  it("counts the languages with at least 3% of the share", () => {
    const raw = build([
      repository("a/a", 89, "TypeScript"),
      repository("a/b", 7, "Go"),
      repository("a/c", 3, "Rust"), // exactly 3%
      repository("a/d", 1, "Zig"), // below
    ]);
    expect(personaSignals(raw, null).languagesOver3Percent).toBe(3);
  });

  it("computes the repositories with commits and the share of the top one", () => {
    const raw = build([
      repository("a/a", 60, null),
      repository("a/b", 30, "Go"),
      repository("a/c", 10, "Go"),
      repository("a/d", 0, "Go"),
    ]);
    const result = personaSignals(raw, null);
    expect(result.repositoriesWithCommits).toBe(3);
    expect(result.topRepositoryShare).toBeCloseTo(0.6);
  });

  it("gives a top repository share of 0 without commit", () => {
    const result = personaSignals(build([]), null);
    expect(result.repositoriesWithCommits).toBe(0);
    expect(result.topRepositoryShare).toBe(0);
  });

  it("takes the totals and the previous total from the raw data", () => {
    const { data } = loadFixture("active-year");
    const result = personaSignals(data, null);
    const c = data.contributions;
    expect(result.contributions).toBe(
      c.contributionCalendar.totalContributions,
    );
    expect(result.previousContributions).toBe(data.previousTotal);
    expect(result.commits).toBe(c.totalCommitContributions);
    expect(result.pullRequests).toBe(c.totalPullRequestContributions);
    expect(result.issues).toBe(c.totalIssueContributions);
    expect(result.reviews).toBe(c.totalPullRequestReviewContributions);
    expect(result.newRepositories).toBe(c.totalRepositoryContributions);
  });
});
