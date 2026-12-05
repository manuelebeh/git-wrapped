export const FIRST_YEAR = 2008; // GitHub launch

export function currentYear(): number {
  return new Date().getUTCFullYear();
}

export function parseYear(value: string): number | null {
  const year = Number(value);
  if (!Number.isInteger(year) || year < FIRST_YEAR || year > currentYear())
    return null;
  return year;
}
