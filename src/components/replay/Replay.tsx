"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { CopilotSky } from "@/components/backdrop/CopilotSky";
import { CardCarousel, useCardChoice } from "@/components/card/CardCarousel";
import { cardContent, cardPreviews } from "@/components/card/card-content";
import { HuePicker } from "@/components/card/HuePicker";
import {
  useCanShare,
  useCopied,
  useShareFile,
} from "@/components/card/use-share";
import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { localizedPath } from "@/i18n/seo";
import type { WrappedStats } from "@/lib/stats/types";
import { RecapBento } from "./RecapBento";

// After the reel: every point of the year, as a bento in the Copilot style (design §7): dark
// glass cards whose rim shines at rest; hovered (a tap fires the same pointer event) or focused,
// a card wakes with a mini sky of its own and a 3D solid. One awake card at a time.
export function Replay({
  stats,
  onReplay,
}: {
  stats: WrappedStats;
  onReplay: () => void;
}) {
  const t = useTranslations("Replay");
  const reduced = usePrefersReducedMotion();

  return (
    <main className="relative isolate min-h-dvh px-5 py-10 text-white sm:px-8">
      {/* A height that does not follow the address bar (lvh, not inset-0): resized while it
          slid away, Android Chrome painted the aurora's lines as solid blocks of colour. */}
      <div className="fixed inset-x-0 top-0 -z-10 h-lvh">
        <CopilotSky paused={reduced} />
      </div>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
        <header
          className="flex flex-wrap items-end justify-between gap-4"
          data-chapter="activity"
        >
          <div>
            <p className="type-text text-sm text-white/60">{stats.username}</p>
            <h1 className="type-display text-white text-[clamp(2.4rem,6vw,4.25rem)]">
              {t("title", { year: stats.year })}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={onReplay}
              className="type-text rounded-full bg-white px-5 py-2 text-sm font-bold text-ground transition hover:bg-white/85"
            >
              {t("replay")}
            </button>
            <Link
              href="/"
              className="type-text text-sm text-white/70 hover:text-white"
            >
              {t("home")}
            </Link>
          </div>
        </header>

        <RecapBento
          stats={stats}
          label={t("title", { year: stats.year })}
          rail
        />

        <ShareRow stats={stats} />
      </div>
    </main>
  );
}

function ShareRow({ stats }: { stats: WrappedStats }) {
  const t = useTranslations("Slides.summary");
  const story = useTranslations("Story");
  const locale = useLocale();
  const canShare = useCanShare();
  const [copied, setCopied] = useCopied();
  const { username: login, year } = stats;
  const cards = cardPreviews(
    cardContent(stats, useTranslations(), useFormatter()),
  );
  const choice = useCardChoice(cards, login, year);
  const file = useShareFile(canShare, choice.image, choice.fileName);
  const shareTitle = story("title", { username: login, year });
  const href = () =>
    new URL(
      localizedPath(locale as Locale, `/${login}/${year}`),
      window.location.origin,
    ).toString();
  const button =
    "type-text rounded-full bg-white/10 px-5 py-2 text-sm font-bold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20";

  return (
    <section
      aria-label={t("cards")}
      className="flex min-w-0 flex-col items-center gap-4"
    >
      <h2 className="type-display-light text-2xl">{choice.card.title}</h2>
      <CardCarousel cards={cards} choice={choice} width="15rem" spread />
      <HuePicker value={choice.hue} onChange={choice.pick} />
      <div className="flex flex-wrap justify-center gap-3">
        {canShare ? (
          <button
            type="button"
            className={button}
            onClick={async () => {
              try {
                await navigator.share({
                  title: shareTitle,
                  url: href(),
                  ...(file ? { files: [file] } : {}),
                });
              } catch {
                // Closed by the user, or refused: nothing to do.
              }
            }}
          >
            {t("share")}
          </button>
        ) : null}
        <button
          type="button"
          className={button}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(href());
              setCopied(true);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? t("copied") : t("copy")}
        </button>
        <a href={choice.image} download={choice.fileName} className={button}>
          {t("download")}
        </a>
      </div>
      <p className="sr-only" aria-live="polite">
        {copied ? t("copied") : ""}
      </p>
    </section>
  );
}
