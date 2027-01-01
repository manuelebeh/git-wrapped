export const FIRST_YEAR = 2008; // GitHub launch

export type YearResolution =
  { year: number } | { redirectTo: number; permanent?: boolean };

/** The current year in UTC. The only place of this module that reads the clock. */
export function currentYear(now: Date = new Date()): number {
  return now.getUTCFullYear();
}

/**
 * The year a head to head compares, and the one the landing form selects by default: the
 * current one, except in January, when it has barely started: almost every duel would end 0–0
 * and every Wrapped would be empty. Then it is the year that just ended.
 */
export function vsYear(now: Date = new Date()): number {
  const year = currentYear(now);
  return now.getUTCMonth() === 0 ? year - 1 : year;
}

function parseInteger(value: string): number | null {
  if (!/^\d{1,9}$/.test(value)) return null;
  return Number(value);
}

/**
 * Cheap check usable before any query: the creation year is not known yet, so only the
 * bounds 2008 and the current year apply. Garbage and future years go to the current year.
 */
export function checkYear(value: string, now: Date): YearResolution {
  const current = currentYear(now);
  const year = parseInteger(value);
  if (year === null || year > current) return { redirectTo: current };
  if (year < FIRST_YEAR) return { redirectTo: FIRST_YEAR };
  if (value !== String(year)) return { redirectTo: year, permanent: true };
  return { year };
}

/** Full check, once the account creation date is known: valid years are creation year to now. */
export function resolveYear(
  value: string,
  { createdAt, now }: { createdAt: string; now: Date },
): YearResolution {
  const first = Math.max(FIRST_YEAR, new Date(createdAt).getUTCFullYear());
  const current = currentYear(now);
  const year = parseInteger(value);
  if (year === null || year > current) return { redirectTo: current };
  if (year < first) return { redirectTo: Math.min(first, current) };
  if (value !== String(year)) return { redirectTo: year, permanent: true };
  return { year };
}

/** The years a Wrapped can exist for, newest first: from `first` up to `current`. */
export function yearsBetween(first: number, current: number): number[] {
  const years: number[] = [];
  for (
    let year = current;
    year >= Math.min(Math.max(first, FIRST_YEAR), current);
    year--
  ) {
    years.push(year);
  }
  return years;
}

/** The years a Wrapped can exist for, newest first: from `first` to the current year. */
export function yearsFrom(first: number, now: Date = new Date()): number[] {
  return yearsBetween(first, currentYear(now));
}

/**
 * The year the landing form shows as selected: the one the visitor picked, else the default.
 * A year missing from `available` (newest first, never empty) is skipped; an account created
 * after the default year gets its newest one.
 */
export function selectedYear(
  available: number[],
  picked: number | null,
  defaultYear: number,
): number {
  if (picked !== null && available.includes(picked)) return picked;
  return available.includes(defaultYear) ? defaultYear : available[0];
}
