import Image from "next/image";
import { useTranslations } from "next-intl";
import type { VsComparison, VsSide } from "@/lib/stats/compare";
import type { WrappedStats } from "@/lib/stats/types";

// The top of the head to head: two profiles facing each other with the score between them in
// large figures (the winner's side in white, the other dimmed), then one line that says who won.
export function VsDuel({
  left,
  right,
  year,
  comparison,
}: {
  left: WrappedStats;
  right: WrappedStats;
  year: number;
  comparison: VsComparison;
}) {
  const t = useTranslations("Vs");
  const { winner, leftWins, rightWins } = comparison;
  const winnerStats = winner === "left" ? left : right;

  return (
    <section
      aria-labelledby="vs-headline"
      className="flex flex-col items-center gap-8 text-center"
    >
      <p className="type-text text-xs font-bold uppercase tracking-[0.22em] text-white/60">
        {t("eyebrow", { year })}
      </p>

      <div className="grid w-full max-w-4xl grid-cols-2 items-center gap-4 sm:grid-cols-[1fr_auto_1fr] sm:gap-8">
        <div
          className="col-span-2 flex items-center justify-center gap-4 sm:order-none sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:flex-col sm:gap-2"
          aria-hidden="true"
        >
          <p className="type-display flex items-baseline gap-3 text-[clamp(4rem,14vw,8.5rem)] leading-none tabular-nums">
            <span
              className={winner === "right" ? "text-white/45" : "text-white"}
            >
              {leftWins}
            </span>
            <span className="text-[0.4em] text-white/30">–</span>
            <span
              className={winner === "left" ? "text-white/45" : "text-white"}
            >
              {rightWins}
            </span>
          </p>
          <p className="type-text text-sm text-white/55">{t("scoreCaption")}</p>
        </div>
        <Contender
          stats={left}
          side="left"
          winner={winner}
          order="sm:col-start-1 sm:row-start-1"
        />
        <Contender
          stats={right}
          side="right"
          winner={winner}
          order="sm:col-start-3 sm:row-start-1"
        />
      </div>

      <h1
        id="vs-headline"
        className="type-display max-w-4xl text-balance text-3xl text-white [overflow-wrap:anywhere] sm:text-5xl"
      >
        {winner === "tie"
          ? t("headlineTie")
          : t("headlineWin", { login: winnerStats.username })}
      </h1>
      {/* The figures of the score are hidden from screen readers: this says it in words, right
          after the headline a heading jump lands on. */}
      <p className="sr-only">
        {t("scoreSpoken", {
          left: left.username,
          right: right.username,
          leftWins,
          rightWins,
        })}
      </p>
    </section>
  );
}

function Contender({
  stats,
  side,
  winner,
  order,
}: {
  stats: WrappedStats;
  side: Exclude<VsSide, "tie">;
  winner: VsSide;
  order: string;
}) {
  const t = useTranslations("Vs");
  const wins = winner === side;
  return (
    <div
      className={`relative flex min-w-0 flex-col items-center gap-3 rounded-3xl border bg-white/[0.04] px-4 pt-7 pb-5 backdrop-blur-sm sm:px-6 sm:pt-8 sm:pb-6 ${order} ${
        wins ? "border-key" : "border-white/15"
      }`}
    >
      {wins ? (
        <span className="type-text absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-key px-3 py-1 text-[0.65rem] font-bold uppercase tracking-[0.16em] text-ground ring-2 ring-ground">
          {t("winnerBadge")}
        </span>
      ) : null}
      <Image
        src={stats.avatarUrl}
        alt=""
        width={240}
        height={240}
        priority
        className="size-24 rounded-full object-cover ring-2 ring-white/60 sm:size-36"
      />
      <p className="type-text max-w-full truncate text-sm font-bold text-white sm:text-base">
        @{stats.username}
      </p>
    </div>
  );
}
