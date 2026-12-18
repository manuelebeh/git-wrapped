import type { WrappedStats } from "./types";

// Head to head (docs/stats.md §9): four counted metrics, a score and a winner, then two
// informative rows that never count.

export type VsMetricId = "commits" | "streak" | "actionDays" | "stars";

export type VsSide = "left" | "right" | "tie";

export interface VsMetricRow {
  id: VsMetricId;
  left: number;
  right: number;
  winner: VsSide;
  /** Share of the left person in the pair, 0 to 1 (0.5 when both are 0): the width of the bar. */
  leftShare: number;
}

export interface VsComparison {
  leftWins: number;
  rightWins: number;
  /** The side with more metrics won; equal wins make it a tie. */
  winner: VsSide;
  metrics: VsMetricRow[];
  /** 0 = January … 11 = December; null for a year without contributions. */
  busiestMonth: { left: number | null; right: number | null };
  topLanguage: { left: string | null; right: string | null };
}

/** Days with at least one contribution (S-09). */
export function activeDays(stats: WrappedStats): number {
  return stats.rhythm.calendar.filter((day) => day.count > 0).length;
}

export function pickWinner(left: number, right: number): VsSide {
  if (left === right) return "tie";
  return left > right ? "left" : "right";
}

export function compareWrapped(
  left: WrappedStats,
  right: WrappedStats,
): VsComparison {
  const rows: { id: VsMetricId; left: number; right: number }[] = [
    { id: "commits", left: left.totals.commits, right: right.totals.commits },
    {
      id: "streak",
      left: left.rhythm.longestStreak?.days ?? 0,
      right: right.rhythm.longestStreak?.days ?? 0,
    },
    { id: "actionDays", left: activeDays(left), right: activeDays(right) },
    { id: "stars", left: left.starsTotal ?? 0, right: right.starsTotal ?? 0 },
  ];

  const metrics = rows.map((row): VsMetricRow => {
    const sum = row.left + row.right;
    return {
      ...row,
      winner: pickWinner(row.left, row.right),
      leftShare: sum === 0 ? 0.5 : row.left / sum,
    };
  });

  const leftWins = metrics.filter((row) => row.winner === "left").length;
  const rightWins = metrics.filter((row) => row.winner === "right").length;

  return {
    leftWins,
    rightWins,
    winner: pickWinner(leftWins, rightWins),
    metrics,
    busiestMonth: {
      left: left.rhythm.busiestMonth,
      right: right.rhythm.busiestMonth,
    },
    topLanguage: {
      left: left.languages.top[0]?.name ?? null,
      right: right.languages.top[0]?.name ?? null,
    },
  };
}
