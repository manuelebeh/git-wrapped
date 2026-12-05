import type { RawGitHubData } from "@/lib/github/types";
import type { Totals } from "./types";

// Totals of a Wrapped (docs/stats.md §3). Pure functions: no clock, no machine time zone.

/**
 * S-01 to S-07, read as GitHub returns them. S-07 (private contributions) is already
 * included in S-01: it is never added to it.
 */
export function computeTotals(raw: RawGitHubData): Totals {
  const c = raw.contributions;
  return {
    contributions: c.contributionCalendar.totalContributions, // S-01
    commits: c.totalCommitContributions, // S-02
    pullRequests: c.totalPullRequestContributions, // S-03
    issues: c.totalIssueContributions, // S-04
    reviews: c.totalPullRequestReviewContributions, // S-05
    newRepositories: c.totalRepositoryContributions, // S-06
    restricted: c.restrictedContributionsCount, // S-07
  };
}

/**
 * S-08: change of S-01 versus the same dates of Y−1, in %:
 * round((S-01(Y) − S-01(Y−1)) / S-01(Y−1) × 100), to the nearest integer, halves away
 * from zero (−12.5 gives −13, 12.5 gives 13). `null` when S-01(Y−1) is 0.
 */
export function previousYearDelta(raw: RawGitHubData): number | null {
  const previous = raw.previousTotal;
  if (previous === 0) return null;
  const current = raw.contributions.contributionCalendar.totalContributions;
  const percent = ((current - previous) * 100) / previous;
  // `|| 0` turns -0 into 0.
  return Math.sign(percent) * Math.round(Math.abs(percent)) || 0;
}
