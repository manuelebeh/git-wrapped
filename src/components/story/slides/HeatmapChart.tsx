"use client";

import { motion } from "motion/react";
import { useStoryPlayback } from "../StoryContext";
import type { HeatmapMonth } from "./heatmap";

/** Shades of the key, from no contribution to the busiest days. */
const LEVELS = ["bg-key/10", "bg-key/30", "bg-key/55", "bg-key/80", "bg-key"];

// The year as small month grids (US-07). After a beat, every month but the busiest dims.
// Hidden from screen readers: the slide label says the same in words.
export function HeatmapChart({
  months,
  labels,
  busiest,
}: {
  months: HeatmapMonth[];
  labels: string[];
  busiest: number | null;
}) {
  const { reduced } = useStoryPlayback();
  return (
    <div
      aria-hidden="true"
      className="mt-[7cqw] grid w-full grid-cols-4 gap-x-[3cqw] gap-y-[3.5cqw]"
    >
      {months.map((month, i) => {
        const dim = busiest !== null && month.month !== busiest;
        return (
          <motion.div
            key={month.month}
            initial={{ opacity: 1 }}
            animate={{ opacity: dim ? 0.3 : 1 }}
            transition={{
              delay: reduced ? 0 : 1.6,
              duration: reduced ? 0 : 0.6,
            }}
          >
            <p
              className={`type-text text-caption mb-[1cqw] ${dim ? "" : "font-bold"}`}
            >
              {labels[i]}
            </p>
            <div className="grid grid-cols-6 grid-rows-7 gap-[0.6cqw]">
              {month.cells.map((cell) => (
                <span
                  key={cell.date}
                  className={`aspect-square rounded-[0.6cqw] ${LEVELS[cell.level]}`}
                  style={{ gridColumn: cell.column + 1, gridRow: cell.row + 1 }}
                />
              ))}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
