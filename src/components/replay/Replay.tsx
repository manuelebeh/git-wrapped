"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { CopilotSky } from "@/components/backdrop/CopilotSky";
import { CARD_VERSION } from "@/components/card/card-version";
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
      <div className="fixed inset-0 -z-10">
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

        <RecapBento stats={stats} label={t("title", { year: stats.year })} />

        <ShareRow login={stats.username} year={stats.year} />
      </div>
    </main>
  );
}

function ShareRow({ login, year }: { login: string; year: number }) {
  const t = useTranslations("Slides.summary");
  const locale = useLocale();
  const [copied, setCopied] = useState(false);
  const href = () =>
    new URL(
      localizedPath(locale as Locale, `/${login}/${year}`),
      window.location.origin,
    ).toString();
  const image = `/api/og/${locale}/${login}/${year}/story?v=${CARD_VERSION}`;
  const button =
    "type-text rounded-full bg-white/10 px-5 py-2 text-sm font-bold text-white ring-1 ring-white/25 backdrop-blur transition hover:bg-white/20";

  return (
    <div className="flex flex-wrap gap-3">
      <button
        type="button"
        className={button}
        onClick={async () => {
          try {
            if (navigator.share) {
              await navigator.share({ title: `Wrapped ${year}`, url: href() });
            } else {
              await navigator.clipboard.writeText(href());
              setCopied(true);
            }
          } catch {
            setCopied(false);
          }
        }}
      >
        {t("share")}
      </button>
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
      <a
        href={image}
        download={`git-wrapped-${login}-${year}.png`}
        className={button}
      >
        {t("download")}
      </a>
    </div>
  );
}
