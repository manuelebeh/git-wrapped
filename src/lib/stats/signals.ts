import type { RawGitHubData } from "@/lib/github/types";
import { languageShares } from "./languages";
import { periodDayCount, periodDays } from "./period";
import { computeRhythm } from "./rhythm";
import { computeTotals } from "./totals";
import type { PersonaSignals } from "./types";

// Inputs of the persona rules (docs/stats.md §6). Pure functions: no fetch, no clock.

/** Hours of the night owl (P-01): 22:00 to 03:59. */
const NIGHT_HOURS = [22, 23, 0, 1, 2, 3];
/** Hours of the early bird (P-02): 05:00 to 08:59. */
const MORNING_HOURS = [5, 6, 7, 8];
/** A language counts for P-06 from this share (0 to 1). */
const MIN_LANGUAGE_SHARE = 0.03;

/** Commits of the wanted hours / all commits of the profile; null without profile. */
function shareOfHours(hours: number[] | null, wanted: number[]): number | null {
  if (hours === null) return null;
  const all = hours.reduce((sum, count) => sum + count, 0);
  if (all === 0) return null;
  return wanted.reduce((sum, hour) => sum + hours[hour], 0) / all;
}

/** Every number the persona rules need, computed from the raw data and the commit sample. */
export function personaSignals(
  raw: RawGitHubData,
  commitDates: string[] | null,
): PersonaSignals {
  const totals = computeTotals(raw);
  const rhythm = computeRhythm(raw, commitDates);

  // Contributions of the busiest month (S-12) / S-01, 0 when S-01 is 0.
  let busiestMonthShare = 0;
  if (totals.contributions > 0 && rhythm.busiestMonth !== null) {
    const inMonth = rhythm.calendar
      .filter((day) => Number(day.date.slice(5, 7)) - 1 === rhythm.busiestMonth)
      .reduce((sum, day) => sum + day.count, 0);
    busiestMonthShare = inMonth / totals.contributions;
  }

  const byRepository = raw.contributions.commitContributionsByRepository.map(
    (entry) => entry.contributions.totalCount,
  );
  const commitTotal = byRepository.reduce((sum, count) => sum + count, 0);

  return {
    contributions: totals.contributions,
    previousContributions: raw.previousTotal,
    periodDays: periodDayCount(raw),
    activeDays: periodDays(raw).filter((day) => day.contributionCount >= 1)
      .length,
    commits: totals.commits,
    pullRequests: totals.pullRequests,
    issues: totals.issues,
    reviews: totals.reviews,
    newRepositories: totals.newRepositories,
    longestStreakDays: rhythm.longestStreak?.days ?? 0,
    weekendShare: rhythm.weekendShare ?? 0,
    busiestMonthShare,
    nightShare: shareOfHours(rhythm.hours, NIGHT_HOURS),
    morningShare: shareOfHours(rhythm.hours, MORNING_HOURS),
    languagesOver3Percent: languageShares(raw).filter(
      (language) => language.share >= MIN_LANGUAGE_SHARE,
    ).length,
    repositoriesWithCommits: byRepository.filter((count) => count >= 1).length,
    topRepositoryShare:
      commitTotal > 0 ? Math.max(...byRepository) / commitTotal : 0,
  };
}
