"use client";

import { motion } from "motion/react";
import { useStoryPlayback } from "../StoryContext";

// The 24-hour profile (S-15) as bars, the peak hour in full key. Hidden from screen
// readers: the line under it says the peak hour in words.
export function HourChart({
  hours,
  axis,
}: {
  hours: number[];
  /** Labels for 0, 6, 12 and 18 h, formatted for the locale. */
  axis: string[];
}) {
  const { reduced } = useStoryPlayback();
  const max = Math.max(...hours, 1);
  const peak = hours.indexOf(max);
  return (
    <div aria-hidden="true" className="mt-[8cqw] w-full">
      <div className="flex h-[30cqw] items-end gap-[0.7cqw]">
        {hours.map((count, hour) => (
          <motion.span
            // biome-ignore lint/suspicious/noArrayIndexKey: the hour is the identity
            key={hour}
            className={`flex-1 origin-bottom rounded-t-[0.6cqw] ${hour === peak ? "bg-key" : "bg-key/45"}`}
            style={{ height: `${Math.max(2, (count / max) * 100)}%` }}
            initial={{ scaleY: reduced ? 1 : 0 }}
            animate={{ scaleY: 1 }}
            transition={{
              duration: reduced ? 0 : 0.5,
              delay: reduced ? 0 : 0.3 + hour * 0.03,
              ease: [0.25, 0.9, 0.35, 1],
            }}
          />
        ))}
      </div>
      <div className="type-text text-caption mt-[1.5cqw] grid grid-cols-4">
        {axis.map((label) => (
          <span key={label}>{label}</span>
        ))}
      </div>
    </div>
  );
}
