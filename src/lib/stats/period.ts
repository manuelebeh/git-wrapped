import type { RawContributionDay, RawGitHubData } from "@/lib/github/types";

// The period of a Wrapped (docs/stats.md §1). Pure functions: no clock, no machine time zone.

const DAY_MS = 86_400_000;

/** First and last day of the period, YYYY-MM-DD. */
export function periodBounds(raw: RawGitHubData): {
  first: string;
  last: string;
} {
  return {
    first: raw.period.from.slice(0, 10),
    last: raw.period.to.slice(0, 10),
  };
}

/**
 * The days of GitHub's contribution calendar that fall in the period, in date order.
 * The calendar starts on a Sunday, so its first days can belong to the previous year.
 */
export function periodDays(raw: RawGitHubData): RawContributionDay[] {
  const { first, last } = periodBounds(raw);
  return raw.contributions.contributionCalendar.weeks
    .flatMap((week) => week.contributionDays)
    .filter((day) => day.date >= first && day.date <= last)
    .sort((a, b) => a.date.localeCompare(b.date));
}

/** 365 or 366 for a past year; days from January 1 to the end of the period for the current year. */
export function periodDayCount(raw: RawGitHubData): number {
  const { first, last } = periodBounds(raw);
  return Math.round((Date.parse(last) - Date.parse(first)) / DAY_MS) + 1;
}

/** The period stops before December 31: the Wrapped is "so far". */
export function isInProgress(raw: RawGitHubData): boolean {
  return periodBounds(raw).last < `${raw.period.from.slice(0, 4)}-12-31`;
}

/** The year Y of the Wrapped. */
export function periodYear(raw: RawGitHubData): number {
  return Number(raw.period.from.slice(0, 4));
}
