"use client";

import { useState } from "react";
import { CopilotSky, type SkyLook } from "@/components/backdrop/CopilotSky";
import {
  type AssetIcon,
  type AssetTone,
  InlineAsset,
} from "@/components/story/InlineAsset";
import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";
import type { VsSide } from "@/lib/stats/compare";

// One counted round of the duel, as a recap card (docs/design.md §10, §11): both values face to
// face, the winner's in white with the gap it won by, the loser's dimmed, and a thin tug-of-war
// line between them. Hovered, the card wakes with a sky of its own, like the recap cards.
export function VsMetricCard({
  label,
  icon,
  tone,
  look,
  left,
  right,
  leftLogin,
  rightLogin,
  winner,
  leftShare,
  gap,
  levelLabel,
  summary,
  awake,
  onWake,
  onSleep,
}: {
  label: string;
  icon: AssetIcon;
  tone: AssetTone;
  look: SkyLook;
  left: string;
  right: string;
  leftLogin: string;
  rightLogin: string;
  winner: VsSide;
  leftShare: number;
  /** The gap the winner won by, already formatted ("+3,247"); null for a tie. */
  gap: string | null;
  levelLabel: string;
  /** Spoken version of the round for screen readers, with its result. */
  summary: string;
  /** Hovered or tapped; the scoreboard keeps one round awake at a time. */
  awake: boolean;
  onWake: () => void;
  onSleep: () => void;
}) {
  const reduced = usePrefersReducedMotion();
  const [skyMounted, setSkyMounted] = useState(false);
  if (awake && !skyMounted) setSkyMounted(true);

  return (
    <article
      data-awake={awake || undefined}
      onPointerEnter={onWake}
      onPointerLeave={(event) => {
        // A lifted finger leaves at once: a tapped card stays awake until another is tapped.
        if (event.pointerType !== "touch") onSleep();
      }}
      className="recap-card recap-card-flat relative overflow-hidden rounded-3xl p-px transition-transform duration-300 hover:-translate-y-1 motion-reduce:hover:translate-y-0"
    >
      <div className="@container relative flex h-full min-h-44 flex-col overflow-hidden rounded-[calc(1.5rem-1px)] bg-ground p-5 sm:p-6">
        {skyMounted ? (
          <div
            aria-hidden="true"
            className="recap-sky pointer-events-none absolute inset-0"
          >
            <CopilotSky
              sky={look.sky}
              hue={look.hue}
              grain={false}
              paused={reduced || !awake}
            />
            <span className="absolute inset-0 bg-[linear-gradient(180deg,rgb(10_11_30/0.55),transparent_55%)]" />
          </div>
        ) : null}
        <span
          aria-hidden="true"
          className="recap-decor pointer-events-none absolute inset-2 rounded-[1.1rem] border border-white/10"
        />

        <p className="type-text relative flex items-center gap-2 self-start text-sm font-semibold text-white/60">
          <span className="recap-decor-pill flex items-center gap-2 rounded-full border border-white/15 py-1 pr-3 pl-1.5">
            <span className="text-xl leading-none">
              <InlineAsset
                icon={icon}
                tone={tone}
                shape="orb"
                className="m-0"
              />
            </span>
            {label}
          </span>
          {winner === "tie" ? (
            <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-bold text-white">
              {levelLabel}
            </span>
          ) : null}
        </p>

        <div className="relative mt-5 grid grid-cols-2 gap-4">
          <Side
            size={figureSize(left, right)}
            value={left}
            login={leftLogin}
            wins={winner === "left"}
            dim={winner === "right"}
            gap={winner === "left" ? gap : null}
          />
          <Side
            size={figureSize(left, right)}
            value={right}
            login={rightLogin}
            wins={winner === "right"}
            dim={winner === "left"}
            gap={winner === "right" ? gap : null}
            end
          />
        </div>

        <div
          aria-hidden="true"
          className="relative mt-auto flex h-1.5 gap-0.5 pt-0"
          style={{ marginTop: "1.25rem" }}
        >
          <span
            className={`rounded-full ${winner === "left" ? "bg-key" : "bg-white/25"}`}
            style={{ flexGrow: leftShare * 100, flexBasis: 0 }}
          />
          <span
            className={`rounded-full ${winner === "right" ? "bg-key" : "bg-white/25"}`}
            style={{ flexGrow: (1 - leftShare) * 100, flexBasis: 0 }}
          />
        </div>
        <span className="sr-only">{summary}</span>
      </div>
    </article>
  );
}

/**
 * The font size of a round's two figures: from the card's width (cqi), so they fit at every
 * breakpoint, and smaller past 6 characters ("686 324", "1,234,567"), both sides together so the
 * round stays even.
 */
export function figureSize(left: string, right: string): string {
  const scale = Math.min(1, 6 / Math.max(left.length, right.length, 1));
  return `calc(clamp(1.6rem, 9cqi, 2.9rem) * ${scale.toFixed(3)})`;
}

function Side({
  size,
  value,
  login,
  wins,
  dim,
  gap,
  end = false,
}: {
  size: string;
  value: string;
  login: string;
  wins: boolean;
  dim: boolean;
  gap: string | null;
  end?: boolean;
}) {
  return (
    <div
      className={`min-w-0 ${end ? "text-right" : "text-left"}`}
      aria-hidden="true"
    >
      <p
        style={{ fontSize: size }}
        className={`type-display truncate leading-none tabular-nums ${
          dim ? "text-white/50" : "text-white"
        }`}
      >
        {value}
      </p>
      <p className="type-text mt-2 truncate text-xs font-semibold text-white/55">
        @{login}
      </p>
      {wins && gap ? (
        <p
          className={`type-text mt-2 inline-block rounded-full bg-key px-2.5 py-0.5 text-xs font-bold text-ground ${
            end ? "float-right" : ""
          }`}
        >
          {gap}
        </p>
      ) : null}
    </div>
  );
}
