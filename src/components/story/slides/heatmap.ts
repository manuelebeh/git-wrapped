// Layout of the heatmap slide (US-07): the calendar (S-09) cut into months, each a small
// grid of weeks (columns) by weekdays (rows, Monday first), with GitHub-like levels.

export interface HeatmapCell {
  date: string;
  /** 0 no contribution, 1 to 4 by quartile of the active days. */
  level: number;
  /** Week of the month, 0 to 5. */
  column: number;
  /** 0 Monday … 6 Sunday. */
  row: number;
}

export interface HeatmapMonth {
  /** 0 January … 11 December. */
  month: number;
  total: number;
  cells: HeatmapCell[];
}

/** Level 1 to 4 thresholds: quartiles of the days with at least one contribution. */
export function levelThresholds(counts: number[]): [number, number, number] {
  const active = counts.filter((c) => c > 0).sort((a, b) => a - b);
  if (active.length === 0) return [1, 1, 1];
  const at = (q: number) =>
    active[Math.min(active.length - 1, Math.floor(q * active.length))];
  return [at(0.25), at(0.5), at(0.75)];
}

export function levelOf(
  count: number,
  [q1, q2, q3]: [number, number, number],
): number {
  if (count <= 0) return 0;
  if (count <= q1) return 1;
  if (count <= q2) return 2;
  if (count <= q3) return 3;
  return 4;
}

/** The months present in the calendar, in order, laid out as week columns. */
export function heatmapMonths(
  calendar: { date: string; count: number }[],
): HeatmapMonth[] {
  const thresholds = levelThresholds(calendar.map((day) => day.count));
  const months = new Map<number, HeatmapMonth>();
  for (const day of calendar) {
    const date = new Date(`${day.date}T00:00:00Z`);
    const month = date.getUTCMonth();
    let entry = months.get(month);
    if (!entry) {
      entry = { month, total: 0, cells: [] };
      months.set(month, entry);
    }
    const first = new Date(Date.UTC(date.getUTCFullYear(), month, 1));
    const offset = (first.getUTCDay() + 6) % 7; // Monday = 0
    entry.total += day.count;
    entry.cells.push({
      date: day.date,
      level: levelOf(day.count, thresholds),
      column: Math.floor((date.getUTCDate() - 1 + offset) / 7),
      row: (date.getUTCDay() + 6) % 7,
    });
  }
  return [...months.values()];
}
