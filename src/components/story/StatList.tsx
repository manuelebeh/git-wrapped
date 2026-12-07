"use client";

import { motion } from "motion/react";
import { type AssetIcon, type AssetTone, InlineAsset } from "./InlineAsset";
import { useStoryPlayback } from "./StoryContext";

// Several numbers on one slide, as a list divided by hairlines (docs/design.md §3): an
// asset, a label set light, the number in white, and when the rows compare, a thin bar in
// the asset's hue. Colour lives in the asset and the bar, never in the text.

export interface StatRowData {
  id: string;
  icon: AssetIcon;
  tone: AssetTone;
  label: string;
  value: string;
  /** Under the label, set lighter still. */
  detail?: string;
  /** 0..1 against the list's largest row: draws the bar. */
  share?: number;
}

const BAR: Record<AssetTone, string> = {
  violet: "linear-gradient(90deg, #5b3df5, #b5a3ff)",
  blue: "linear-gradient(90deg, #2f7bff, #8fd3ff)",
  magenta: "linear-gradient(90deg, #b0237a, #ff9ad5)",
  ember: "linear-gradient(90deg, #ff5a3d, #ffd28a)",
  teal: "linear-gradient(90deg, #1990c9, #8ff5e6)",
  lime: "linear-gradient(90deg, #2fa35a, #e6ff8f)",
};

export function StatList({
  rows,
  first = 1,
  className = "mt-[8cqw]",
}: {
  rows: StatRowData[];
  /** The reveal order of the first row. */
  first?: number;
  className?: string;
}) {
  const { reduced } = useStoryPlayback();
  return (
    <ul className={`w-full divide-y divide-white/10 ${className}`}>
      {rows.map((row, i) => {
        const delay = reduced ? 0 : 0.25 + (first + i) * 0.12;
        return (
          <motion.li
            key={row.id}
            className="grid grid-cols-[auto_1fr_auto] items-center gap-x-[3.4cqw] py-[2.8cqw]"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay, ease: [0.2, 0.8, 0.2, 1] }}
          >
            <span className="text-[7.4cqw] leading-none">
              <InlineAsset
                icon={row.icon}
                tone={row.tone}
                shape="orb"
                order={first + i}
                className="m-0"
              />
            </span>
            <span className="min-w-0">
              <span className="type-text block truncate text-[4.3cqw] text-white/55">
                {row.label}
              </span>
              {row.detail ? (
                <span className="type-text block truncate text-[3.3cqw] text-white/35">
                  {row.detail}
                </span>
              ) : null}
              {row.share !== undefined ? (
                <span className="mt-[1.4cqw] block h-[0.9cqw] overflow-hidden rounded-full bg-white/8">
                  <motion.span
                    className="block h-full origin-left rounded-full"
                    style={{
                      width: `${Math.max(3, row.share * 100)}%`,
                      background: BAR[row.tone],
                    }}
                    initial={{ scaleX: reduced ? 1 : 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{
                      duration: reduced ? 0 : 0.9,
                      delay: delay + 0.2,
                      ease: [0.25, 0.9, 0.35, 1],
                    }}
                  />
                </span>
              ) : null}
            </span>
            <span className="type-display text-[7cqw] leading-none text-white tabular-nums">
              {row.value}
            </span>
          </motion.li>
        );
      })}
    </ul>
  );
}
