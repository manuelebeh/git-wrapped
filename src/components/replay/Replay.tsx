"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import {
  CopilotSky,
  SKY_HUES,
  type SkyLook,
  type SkyVariant,
} from "@/components/backdrop/CopilotSky";
import { CARD_VERSION } from "@/components/card/card-version";
import {
  type AssetIcon,
  type AssetTone,
  InlineAsset,
} from "@/components/story/InlineAsset";
import { usePrefersReducedMotion } from "@/components/story/use-prefers-reduced-motion";
import { BENTO_POOL, type SceneName } from "@/components/three/scenes";
import { Universe3D } from "@/components/three/Universe3D";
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
  /** A 3D composition in the card's corner (design §5). */
  scene?: SceneName;
}

const SIZE_CLASS: Record<Size, string> = {
  hero: "col-span-2 row-span-2 min-h-80",
  wide: "col-span-2 min-h-44",
  cell: "col-span-1 min-h-40",
};

/** Each card's chip, by card id. */
const ICON: Record<string, [AssetIcon, AssetTone]> = {
  contributions: ["pulse", "violet"],
  hours: ["clock", "teal"],
  project: ["repo", "magenta"],
  language: ["code", "ember"],
  streak: ["flame", "ember"],
  commits: ["commit", "violet"],
  pulls: ["pull", "magenta"],
  pushes: ["rocket", "blue"],
  reviews: ["review", "teal"],
  issues: ["issue", "ember"],
  month: ["calendar", "blue"],
  weekend: ["sparkle", "lime"],
  kinds: ["zap", "teal"],
  uncommon: ["globe", "blue"],
  origin: ["rocket", "magenta"],
  trophies: ["trophy", "ember"],
  persona: ["sparkle", "violet"],
  created: ["repo", "lime"],
  stars: ["star", "ember"],
  quiet: ["sparkle", "violet"],
};

/** Mini skies, in turn, so neighbouring cards never share a background. */
const CARD_SKIES: SkyVariant[] = [
  "nebula",
  "arcs",
  "planet",
  "aurora",
  "spotlight",
];
const cardLook = (index: number): SkyLook => ({
  sky: CARD_SKIES[index % CARD_SKIES.length],
  hue: SKY_HUES[(index * 2 + 1) % SKY_HUES.length],
});

const randomScene = (): SceneName =>
  BENTO_POOL[Math.floor(Math.random() * BENTO_POOL.length)];

const SCENE_CLASS: Record<Size, string> = {
  hero: "absolute -right-[10%] -bottom-[12%] aspect-square w-[78%]",
  wide: "absolute -right-[2%] top-1/2 aspect-square h-[150%] -translate-y-1/2",
  cell: "absolute -right-[16%] -bottom-[20%] aspect-square w-[68%]",
};

// After the reel: every point of the year, as a bento in the Copilot style (design §7): glass
// cards, each on a small sky of its own, the label set light beside a chip, the value in
// white. Hovered (a tap fires the same pointer event), a card wakes: its solid spins faster, or a random one rises in
// its corner. One hovered card at a time.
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
  const reduced = usePrefersReducedMotion();
  const [hover, setHover] = useState<{ id: string; scene: SceneName } | null>(
    null,
  );
  const wake = (id: string) =>
    setHover((current) =>
      current?.id === id ? current : { id, scene: randomScene() },
    );
  const cards = buildCards(stats, t, format, {
    kindName,
    personaName,
    tone: (id) => tone(id),
    quiet: t("quiet"),
  });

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

        <section
          aria-label={t("title", { year: stats.year })}
          className="grid grid-flow-dense grid-cols-2 gap-4 lg:grid-cols-4"
        >
          {cards.map((card, index) => {
            const look = cardLook(index);
            const [icon, tone] = ICON[card.id] ?? ["sparkle", "violet"];
            const awake = hover?.id === card.id;
            const scene = card.scene ?? (awake ? hover.scene : undefined);
            return (
              <article
                key={card.id}
                data-chapter={card.chapter}
                onPointerEnter={() => wake(card.id)}
                onPointerLeave={(event) => {
                  // A lifted finger leaves at once: a tapped card stays awake.
                  if (event.pointerType === "touch") return;
                  setHover((current) =>
                    current?.id === card.id ? null : current,
                  );
                }}
                className={`group relative overflow-hidden rounded-3xl bg-[linear-gradient(160deg,rgb(255_255_255/0.28),rgb(255_255_255/0.05)_40%,rgb(255_255_255/0.12))] p-px transition-transform duration-300 hover:-translate-y-1 ${SIZE_CLASS[card.size]}`}
              >
                <div className="relative flex h-full flex-col overflow-hidden rounded-[calc(1.5rem-1px)] bg-ground p-6">
                  <CopilotSky
                    sky={look.sky}
                    hue={look.hue}
                    grain={false}
                    paused={reduced || !awake}
                    className="opacity-80 transition-opacity duration-500 group-hover:opacity-100"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(10_11_30/0.55),transparent_55%)]"
                  />
                  {scene ? (
                    <Universe3D
                      key={scene}
                      scene={scene}
                      reduced={reduced}
                      excited={awake && Boolean(card.scene)}
                      className={SCENE_CLASS[card.size]}
                    />
                  ) : null}
                  <p className="type-text relative flex items-center gap-2 text-sm font-semibold text-white/55">
                    <span className="text-xl leading-none">
                      <InlineAsset
                        icon={icon}
                        tone={tone}
                        shape="orb"
                        className="m-0"
                      />
                    </span>
                    {card.label}
                  </p>
                  <p
                    className={`type-display relative mt-3 text-balance text-white ${
                      card.size === "hero"
                        ? "text-[clamp(3.2rem,8vw,6.5rem)] leading-none"
                        : "text-[clamp(1.6rem,3vw,2.4rem)] leading-tight"
                    } ${scene && card.size !== "hero" ? "max-w-[60%]" : ""}`}
                  >
                    {card.value}
                  </p>
                  {card.detail ? (
                    <p
                      className={`type-text relative mt-auto pt-3 text-sm text-white/45 ${
                        scene ? "max-w-[58%]" : "max-w-prose"
                      }`}
                    >
                      {card.detail}
                    </p>
                  ) : null}
                </div>
              </article>
            );
          })}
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
    scene: "bento-stack",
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
      scene: "bento-pipe",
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
      scene: "bento-star",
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
      scene: "bento-ring",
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
      scene: stats.persona ? `persona-${stats.persona.id}` : undefined,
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
