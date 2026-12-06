import { describe, expect, it } from "vitest";
import { loadFixture } from "@/lib/github/__fixtures__";
import { computeStats } from "@/lib/stats/compute";
import { heatmapMonths, levelOf, levelThresholds } from "./heatmap";

describe("levels", () => {
  it("splits the active days in quartiles, 0 for days off", () => {
    const thresholds = levelThresholds([0, 0, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(thresholds).toEqual([3, 5, 7]);
    expect([0, 1, 3, 4, 5, 6, 7, 8].map((c) => levelOf(c, thresholds))).toEqual(
      [0, 1, 1, 2, 2, 3, 3, 4],
    );
  });

  it("handles a calendar without contribution", () => {
    expect(levelOf(0, levelThresholds([0, 0]))).toBe(0);
  });
});

describe("heatmapMonths", () => {
  const { data } = loadFixture("active-year");
  const stats = computeStats(data, null);
  const months = heatmapMonths(stats.rhythm.calendar);

  it("gives the 12 months of a past year, with every day once", () => {
    expect(months.map((m) => m.month)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ]);
    expect(months.reduce((n, m) => n + m.cells.length, 0)).toBe(365);
    expect(months.reduce((n, m) => n + m.total, 0)).toBe(
      stats.totals.contributions,
    );
  });

  it("places each day in its week column and weekday row, Monday first", () => {
    // 1 January 2025 is a Wednesday, 31 March 2025 a Monday.
    const january = months[0].cells[0];
    expect(january).toMatchObject({ date: "2025-01-01", row: 2, column: 0 });
    const march31 = months[2].cells.at(-1);
    expect(march31).toMatchObject({ date: "2025-03-31", row: 0, column: 5 });
    for (const month of months) {
      for (const cell of month.cells) {
        expect(cell.column).toBeLessThanOrEqual(5);
        expect(cell.row).toBeLessThanOrEqual(6);
      }
    }
  });

  it("agrees with the busiest month of the stats (S-12)", () => {
    const busiest = months.reduce((a, b) => (b.total > a.total ? b : a));
    expect(busiest.month).toBe(stats.rhythm.busiestMonth);
  });

  it("keeps only the months so far for the current year", () => {
    const current = computeStats(loadFixture("current-year").data, null);
    const so = heatmapMonths(current.rhythm.calendar);
    expect(so.length).toBe(
      new Date(
        `${current.rhythm.calendar.at(-1)?.date}T00:00:00Z`,
      ).getUTCMonth() + 1,
    );
  });
});
