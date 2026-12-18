"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { cardLook } from "@/components/replay/RecapBento";
import type { AssetIcon, AssetTone } from "@/components/story/InlineAsset";
import type { VsComparison, VsMetricId } from "@/lib/stats/compare";
import type { WrappedStats } from "@/lib/stats/types";
import { VsMetricCard } from "./VsMetricCard";

const ICON: Record<VsMetricId, [AssetIcon, AssetTone]> = {
  commits: ["commit", "violet"],
  streak: ["flame", "ember"],
  actionDays: ["calendar", "blue"],
  stars: ["star", "ember"],
};

// The four counted rounds as recap cards, then two quiet facts that never count.
export function VsScoreboard({
  left,
  right,
  comparison,
}: {
  left: WrappedStats;
  right: WrappedStats;
  comparison: VsComparison;
}) {
  const t = useTranslations("Vs");
  const format = useFormatter();
  // One round awake at a time, like the recap cards (docs/design.md §10).
  const [awake, setAwake] = useState<VsMetricId | null>(null);

  const value = (id: VsMetricId, count: number) =>
    id === "streak" ? t("streakValue", { count }) : format.number(count);
  const month = (index: number | null) =>
    index === null
      ? t("none")
      : format.dateTime(new Date(Date.UTC(2023, index, 1)), {
          month: "long",
          timeZone: "UTC",
        });

  const facts = [
    {
      id: "busiestMonth",
      left: month(comparison.busiestMonth.left),
      right: month(comparison.busiestMonth.right),
    },
    {
      id: "topLanguage",
      left: comparison.topLanguage.left ?? t("none"),
      right: comparison.topLanguage.right ?? t("none"),
    },
  ] as const;

  return (
    <section aria-labelledby="scoreboard-title" className="flex flex-col gap-6">
      <div className="text-center">
        <h2
          id="scoreboard-title"
          className="type-text text-xs font-bold uppercase tracking-[0.22em] text-white/60"
        >
          {t("scoreboard")}
        </h2>
        <p className="type-text mx-auto mt-3 max-w-xl text-pretty text-white/65">
          {t("note")}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {comparison.metrics.map((row, index) => {
          const label = t(`metrics.${row.id}`);
          const [icon, tone] = ICON[row.id];
          const gap = Math.abs(row.left - row.right);
          const leftValue = value(row.id, row.left);
          const rightValue = value(row.id, row.right);
          const gapValue = `+${value(row.id, gap)}`;
          const result =
            row.winner === "tie"
              ? t("roundTie")
              : t("roundWin", {
                  login: row.winner === "left" ? left.username : right.username,
                  gap: gapValue,
                });
          return (
            <VsMetricCard
              key={row.id}
              label={label}
              icon={icon}
              tone={tone}
              look={cardLook(index)}
              left={leftValue}
              right={rightValue}
              leftLogin={left.username}
              rightLogin={right.username}
              winner={row.winner}
              leftShare={row.leftShare}
              gap={row.winner === "tie" ? null : gapValue}
              levelLabel={t("level")}
              summary={`${t("barLabel", {
                label,
                left: leftValue,
                right: rightValue,
                leftLogin: left.username,
                rightLogin: right.username,
              })}. ${result}`}
              awake={awake === row.id}
              onWake={() => setAwake(row.id)}
              onSleep={() =>
                setAwake((current) => (current === row.id ? null : current))
              }
            />
          );
        })}
      </div>

      <dl className="grid gap-3 sm:grid-cols-2">
        {facts.map((fact) => (
          <div
            key={fact.id}
            className="rounded-2xl border border-white/15 bg-white/[0.04] px-5 py-4 backdrop-blur-sm"
          >
            <dt className="type-text text-xs font-bold uppercase tracking-[0.18em] text-white/55">
              {t(`info.${fact.id}`)}
            </dt>
            <dd className="type-text mt-2 grid grid-cols-2 gap-4 text-lg font-bold text-white">
              <span className="truncate">{fact.left}</span>
              <span className="truncate text-right">{fact.right}</span>
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
