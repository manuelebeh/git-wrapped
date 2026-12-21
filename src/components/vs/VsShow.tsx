"use client";

import { useTranslations } from "next-intl";
import { CopilotSky } from "@/components/backdrop/CopilotSky";
import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";
import { Link } from "@/i18n/navigation";
import { compareWrapped } from "@/lib/stats/compare";
import type { WrappedStats } from "@/lib/stats/types";
import { VsDuel } from "./VsDuel";
import { VsProfiles } from "./VsProfiles";
import { VsScoreboard } from "./VsScoreboard";
import { VsSharePanel } from "./VsSharePanel";

// The head to head page (docs/design.md §10): the duel, the scoreboard, a profile tile per
// person that opens their recap cards, then the share panel.
export function VsShow({
  left,
  right,
  year,
  siteUrl,
}: {
  left: WrappedStats;
  right: WrappedStats;
  year: number;
  siteUrl: string;
}) {
  const t = useTranslations("Vs");
  const reduced = usePrefersReducedMotion();
  const comparison = compareWrapped(left, right);

  return (
    <main
      data-chapter="you"
      className="relative isolate min-h-dvh px-5 pt-6 pb-20 text-white sm:px-8"
    >
      <div className="fixed inset-0 -z-10">
        <CopilotSky sky="spotlight" hue="blue" paused={reduced} />
      </div>
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-16 sm:gap-24">
        <header className="flex items-center justify-between gap-4">
          <p className="type-display text-base text-white">
            {t("brand", { year })}
          </p>
          <Link
            href="/"
            className="type-text text-sm font-bold text-white/70 transition-colors hover:text-white"
          >
            {t("getYours")} <span aria-hidden="true">→</span>
          </Link>
        </header>

        <VsDuel left={left} right={right} year={year} comparison={comparison} />
        <VsScoreboard left={left} right={right} comparison={comparison} />
        <VsProfiles left={left} right={right} year={year} />
        <VsSharePanel
          left={left.username}
          right={right.username}
          year={year}
          siteUrl={siteUrl}
        />
      </div>
    </main>
  );
}
