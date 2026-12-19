"use client";

import { motion } from "motion/react";
import { useStoryPlayback } from "../StoryContext";

// Contributions per weekday as seven bars: the busiest in white with its value over it,
// the others translucent. Hidden from screen readers: the headline names the day.
export function WeekBars({
  days,
  labels,
  values,
}: {
  /** Seven counts, in the order of `labels`. */
  days: number[];
  /** Short weekday names, formatted for the locale. */
  labels: string[];
  /** The counts, formatted for the locale. */
  values: string[];
}) {
  const { reduced } = useStoryPlayback();
  const max = Math.max(...days, 1);
  const peak = days.indexOf(max);
  return (
    <div aria-hidden="true" className="mt-[8cqw] w-full">
      <div className="flex h-[40cqw] items-end gap-[2.2cqw]">
        {days.map((count, day) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: the weekday is the identity
            key={day}
            className="relative flex h-full flex-1 flex-col justify-end"
          >
            {day === peak ? (
              <motion.span
                className="type-display absolute inset-x-[-3cqw] text-center text-[3.6cqw] text-ground"
                style={{ bottom: `calc(${(count / max) * 100}% + 1.6cqw)` }}
                initial={{ opacity: 0, y: reduced ? 0 : 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: reduced ? 0 : 1.1 }}
              >
                <span className="inline-block rounded-full bg-white px-[2cqw] py-[0.6cqw] shadow-[0_0_4cqw_rgb(255_255_255/0.45)]">
                  {values[day]}
                </span>
              </motion.span>
            ) : null}
            <motion.span
              className={`block origin-bottom rounded-[1.6cqw] ${
                day === peak
                  ? "bg-white shadow-[0_0_6cqw_rgb(255_255_255/0.35)]"
                  : "bg-white/15"
              }`}
              style={{ height: `${Math.max(4, (count / max) * 100)}%` }}
              initial={{ scaleY: reduced ? 1 : 0 }}
              animate={{ scaleY: 1 }}
              transition={{
                duration: reduced ? 0 : 0.7,
                delay: reduced ? 0 : 0.35 + day * 0.06,
                ease: [0.25, 0.9, 0.35, 1],
              }}
            />
          </div>
        ))}
      </div>
      <div className="type-text mt-[2cqw] flex gap-[2.2cqw] text-[3.4cqw]">
        {labels.map((label, day) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: the weekday is the identity
            key={day}
            className={`flex-1 text-center ${day === peak ? "font-bold text-white" : "text-white/70"}`}
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
