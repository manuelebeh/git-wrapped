import type { RawGitHubData } from "@/lib/github/types";
import { periodDays } from "./period";
import type { Rhythm } from "./types";

// The rhythm stats S-09 to S-15 (docs/stats.md §4). Pure functions: no clock, no machine time zone.

const DAY_MS = 86_400_000;
const MIN_COMMITS_FOR_HOURS = 30;
/** Weekdays (0 = Sunday) in Monday → Sunday order: the tie order of S-13. */
const MONDAY_FIRST = [1, 2, 3, 4, 5, 6, 0];

/** 0 = Sunday … 6 = Saturday, from a YYYY-MM-DD date. */
function weekdayOf(date: string): number {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}

/** Every stat of §4 for the period of `raw`. `commitDates` is the commit sample of S-15, or null. */
export function computeRhythm(
  raw: RawGitHubData,
  commitDates: string[] | null,
): Rhythm {
  const days = periodDays(raw);
  const hasContributions =
    raw.contributions.contributionCalendar.totalContributions > 0;

  const perMonth = new Array<number>(12).fill(0);
  const perWeekday = new Array<number>(7).fill(0);
  let total = 0;
  for (const day of days) {
    perMonth[Number(day.date.slice(5, 7)) - 1] += day.contributionCount;
    perWeekday[weekdayOf(day.date)] += day.contributionCount;
    total += day.contributionCount;
  }

  // Strict ">" keeps the first candidate on ties: earliest month, Monday first.
  let busiestMonth = 0;
  for (let month = 1; month < 12; month++) {
    if (perMonth[month] > perMonth[busiestMonth]) busiestMonth = month;
  }
  let busiestWeekday = MONDAY_FIRST[0];
  for (const weekday of MONDAY_FIRST) {
    if (perWeekday[weekday] > perWeekday[busiestWeekday]) {
      busiestWeekday = weekday;
    }
  }

  return {
    calendar: days.map((day) => ({
      date: day.date,
      count: day.contributionCount,
    })),
    longestStreak: hasContributions ? longestStreak(days) : null,
    daysOff: days.filter((day) => day.contributionCount === 0).length,
    busiestMonth: hasContributions ? busiestMonth : null,
    busiestWeekday: hasContributions ? busiestWeekday : null,
    weekendShare:
      hasContributions && total > 0
        ? (perWeekday[0] + perWeekday[6]) / total
        : null,
    hours: hourProfile(commitDates),
  };
}

/**
 * S-10: the longest run of consecutive days with at least one contribution, among the given days
 * (the days of the period). Ties: the earliest run. null when no day has a contribution.
 */
export function longestStreak(
  days: { date: string; contributionCount: number }[],
): Rhythm["longestStreak"] {
  let best: { days: number; start: string; end: string } | null = null;
  let runStart: string | null = null;
  let runLength = 0;
  let previous: string | null = null;

  for (const day of days) {
    if (day.contributionCount < 1) {
      runStart = null;
      runLength = 0;
    } else {
      const continues =
        runStart !== null &&
        previous !== null &&
        Date.parse(day.date) - Date.parse(previous) === DAY_MS;
      if (continues) {
        runLength++;
      } else {
        runStart = day.date;
        runLength = 1;
      }
      if (best === null || runLength > best.days) {
        best = { days: runLength, start: runStart ?? day.date, end: day.date };
      }
    }
    previous = day.date;
  }
  return best;
}

/**
 * S-15: commits per hour 0–23 in the author's local time. The hour is the one written in the
 * ISO string (its own UTC offset), not converted to UTC. null below 30 commits or without sample.
 */
export function hourProfile(commitDates: string[] | null): number[] | null {
  if (commitDates === null || commitDates.length < MIN_COMMITS_FOR_HOURS) {
    return null;
  }
  const hours = new Array<number>(24).fill(0);
  for (const date of commitDates) {
    const hour = Number(date.slice(11, 13));
    if (hour >= 0 && hour < 24) hours[hour]++;
  }
  return hours;
}
