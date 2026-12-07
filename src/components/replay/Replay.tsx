"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import { localizedPath } from "@/i18n/seo";
import type { Chapter } from "@/lib/design/chapters";
import { shortRepoName } from "@/lib/stats/portrait";
import type { PersonaId, ProjectKind, WrappedStats } from "@/lib/stats/types";

type Size = "hero" | "wide" | "cell";

interface BentoCard {
  id: string;
  chapter: Chapter;
  label: string;
  value: string;
  detail?: string;
  size: Size;
}

const SIZE_CLASS: Record<Size, string> = {
  hero: "col-span-2 row-span-2 min-h-72",
  wide: "col-span-2 min-h-40",
  cell: "col-span-1 min-h-36",
};

// After the reel: every point of the year, as bento cells in the story's own colours.
export function Replay({
  stats,
  onReplay,
}: {
  stats: WrappedStats;
  onReplay: () => void;
}) {
  const t = useTranslations("Replay");
  const tone = useTranslations("Slides.time");
  const format = useFormatter();
  const kindName = useKindNames();
  const personaName = usePersonaName(stats.persona?.id ?? null);
  const cards = buildCards(stats, t, format, {
    kindName,
    personaName,
    tone: (id) => tone(id),
    quiet: t("quiet"),
  });

  return (
    <main className="min-h-dvh bg-ground px-5 py-10 text-white sm:px-8">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header
          className="flex items-end justify-between gap-4"
          data-chapter="activity"
        >
          <div>
            <p className="type-text text-sm text-white/60">{stats.username}</p>
            <h1 className="type-display text-key text-[clamp(2.4rem,6vw,4.25rem)]">
              {t("title", { year: stats.year })}
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={onReplay}
              className="type-text rounded-full border border-white px-4 py-2 text-sm font-bold text-white"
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

        <section
          aria-label={t("title", { year: stats.year })}
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          {cards.map((card) => (
            <article
              key={card.id}
              data-chapter={card.chapter}
              className={`relative overflow-hidden bg-ground p-5 ring-1 ring-white/15 ${SIZE_CLASS[card.size]}`}
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-10 -right-8 size-36 rounded-full bg-key/20 blur-3xl"
              />
              <p className="type-text relative text-xs text-white/60">
                {card.label}
              </p>
              <p
                className={`type-display relative mt-3 text-balance text-key ${
                  card.size === "hero"
                    ? "text-[clamp(3.2rem,8vw,6.5rem)] leading-none"
                    : "text-[clamp(1.6rem,3vw,2.4rem)] leading-tight"
                }`}
              >
                {card.value}
              </p>
              {card.detail ? (
                <p className="type-text relative mt-3 max-w-prose text-sm text-key/80">
                  {card.detail}
                </p>
              ) : null}
            </article>
          ))}
        </section>

        <ShareRow login={stats.username} year={stats.year} />
      </div>
    </main>
  );
}

function buildCards(
  stats: WrappedStats,
  t: ReturnType<typeof useTranslations<"Replay">>,
  format: ReturnType<typeof useFormatter>,
  extra: {
    kindName: (id: ProjectKind) => string;
    personaName: string | null;
    tone: (id: WrappedStats["portrait"]["timeTone"]) => string;
    quiet: string;
  },
): BentoCard[] {
  if (stats.totals.contributions === 0) {
    return [
      {
        id: "quiet",
        chapter: "activity",
        label: t("title", { year: stats.year }),
        value: extra.quiet,
        size: "wide",
      },
    ];
  }

  const { totals, portrait, languages, rhythm } = stats;
  const cards: BentoCard[] = [];
  const add = (card: BentoCard) => cards.push(card);
  const percent = (share: number) =>
    format.number(share, { style: "percent", maximumFractionDigits: 0 });

  add({
    id: "contributions",
    chapter: "activity",
    label: t("contributionsLabel"),
    value: format.number(totals.contributions),
    detail: t("contributions", { count: totals.contributions }),
    size: "hero",
  });

  if (portrait.estimatedHours > 0) {
    add({
      id: "hours",
      chapter: "rhythm",
      label: t("hoursLabel"),
      value: format.number(portrait.estimatedHours),
      detail: `${t("hours", { count: portrait.estimatedHours })}. ${extra.tone(portrait.timeTone)}`,
      size: "wide",
    });
  }

  if (portrait.longestProject) {
    add({
      id: "project",
      chapter: "code",
      label: t("projectLabel"),
      value: shortRepoName(
        portrait.longestProject.nameWithOwner,
        stats.username,
      ),
      detail: t("commits", { count: portrait.longestProject.commits }),
      size: "wide",
    });
  }

  if (languages.top[0]) {
    add({
      id: "language",
      chapter: "code",
      label: t("languageLabel"),
      value: languages.top[0].name,
      detail: t("language", { share: percent(languages.top[0].share) }),
      size: "cell",
    });
  }

  if (rhythm.longestStreak) {
    add({
      id: "streak",
      chapter: "rhythm",
      label: t("streakLabel"),
      value: format.number(rhythm.longestStreak.days),
      detail: t("streak", { count: rhythm.longestStreak.days }),
      size: "cell",
    });
  }

  if (totals.commits > 0) {
    add({
      id: "commits",
      chapter: "activity",
      label: t("commitsLabel"),
      value: format.number(totals.commits),
      detail: t("commits", { count: totals.commits }),
      size: "cell",
    });
  }

  if (totals.pullRequests > 0) {
    add({
      id: "pulls",
      chapter: "activity",
      label: t("pullsLabel"),
      value: format.number(totals.pullRequests),
      detail: t("pulls", { count: totals.pullRequests }),
      size: "cell",
    });
  }

  if (portrait.pushes && portrait.pushes.count > 0) {
    add({
      id: "pushes",
      chapter: "activity",
      label: t("pushesLabel"),
      value: format.number(portrait.pushes.count),
      detail: t("pushes", { count: portrait.pushes.count }),
      size: "cell",
    });
  }

  if (totals.reviews > 0) {
    add({
      id: "reviews",
      chapter: "activity",
      label: t("reviewsLabel"),
      value: format.number(totals.reviews),
      detail: t("reviews", { count: totals.reviews }),
      size: "cell",
    });
  }

  if (totals.issues > 0) {
    add({
      id: "issues",
      chapter: "activity",
      label: t("issuesLabel"),
      value: format.number(totals.issues),
      detail: t("issues", { count: totals.issues }),
      size: "cell",
    });
  }

  if (rhythm.busiestMonth !== null) {
    add({
      id: "month",
      chapter: "rhythm",
      label: t("monthLabel"),
      value: format.dateTime(new Date(Date.UTC(2023, rhythm.busiestMonth, 1)), {
        month: "long",
        timeZone: "UTC",
      }),
      size: "cell",
    });
  }

  if (rhythm.weekendShare !== null) {
    add({
      id: "weekend",
      chapter: "rhythm",
      label: t("weekendLabel"),
      value: percent(rhythm.weekendShare),
      detail: t("weekend", { share: percent(rhythm.weekendShare) }),
      size: "cell",
    });
  }

  if (portrait.kinds.length > 0) {
    add({
      id: "kinds",
      chapter: "code",
      label: t("kindsLabel"),
      value: extra.kindName(portrait.kinds[0].id),
      detail: portrait.kinds.map((kind) => extra.kindName(kind.id)).join(", "),
      size: "wide",
    });
  }

  if (portrait.uncommon.length > 0) {
    add({
      id: "uncommon",
      chapter: "code",
      label: t("uncommonLabel"),
      value: portrait.uncommon
        .map((project) => shortRepoName(project.nameWithOwner, stats.username))
        .join(", "),
      size: "wide",
    });
  }

  if (portrait.firstRepository) {
    add({
      id: "origin",
      chapter: "you",
      label: t("originLabel"),
      value: shortRepoName(
        portrait.firstRepository.nameWithOwner,
        stats.username,
      ),
      detail: t("origin", {
        date: format.dateTime(new Date(portrait.firstRepository.createdAt), {
          dateStyle: "long",
          timeZone: "UTC",
        }),
      }),
      size: "wide",
    });
  }

  if (portrait.trophies.length > 0) {
    add({
      id: "trophies",
      chapter: "you",
      label: t("trophiesLabel"),
      value: String(portrait.trophies.length),
      detail: portrait.trophies.map((trophy) => trophy.name).join(", "),
      size: "wide",
    });
  }

  if (extra.personaName) {
    add({
      id: "persona",
      chapter: "you",
      label: t("personaLabel"),
      value: extra.personaName,
      size: "wide",
    });
  }

  if (totals.newRepositories > 0) {
    add({
      id: "created",
      chapter: "code",
      label: t("createdLabel"),
      value: format.number(totals.newRepositories),
      detail: t("created", { count: totals.newRepositories }),
      size: "cell",
    });
  }

  if (stats.starsGained) {
    add({
      id: "stars",
      chapter: "code",
      label: t("starsLabel"),
      value: format.number(stats.starsGained),
      detail: t("stars", { count: stats.starsGained }),
      size: "cell",
    });
  }

  return cards;
}

function useKindNames() {
  const t = useTranslations("Slides.kinds.names");
  return (id: ProjectKind) =>
    ({
      interface: t("interface"),
      mobile: t("mobile"),
      systems: t("systems"),
      lab: t("lab"),
      games: t("games"),
      chain: t("chain"),
      words: t("words"),
      other: t("other"),
    })[id];
}

function usePersonaName(id: PersonaId | null) {
  const t = useTranslations("Slides.persona.names");
  if (!id) return null;
  const names = {
    "night-owl": t("night-owl"),
    "early-bird": t("early-bird"),
    marathoner: t("marathoner"),
    "weekend-warrior": t("weekend-warrior"),
    guardian: t("guardian"),
    polyglot: t("polyglot"),
    builder: t("builder"),
    metronome: t("metronome"),
    sprinter: t("sprinter"),
    comeback: t("comeback"),
    collaborator: t("collaborator"),
    explorer: t("explorer"),
    minimalist: t("minimalist"),
  };
  return names[id];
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
  const image = `/api/og/${locale}/${login}/${year}/story`;
  const button =
    "type-text rounded-full border border-white px-4 py-2 text-sm font-bold text-white";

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
