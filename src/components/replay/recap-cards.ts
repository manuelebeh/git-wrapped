import type { useFormatter, useTranslations } from "next-intl";
import type { SceneName } from "@/components/three/scenes";
import type { Chapter } from "@/lib/design/chapters";
import { shortRepoName } from "@/lib/stats/portrait";
import type { ProjectKind, WrappedStats } from "@/lib/stats/types";

export type RecapSize = "hero" | "wide" | "cell";

export interface RecapCard {
  id: string;
  chapter: Chapter;
  label: string;
  value: string;
  detail?: string;
  size: RecapSize;
  /** A 3D composition in the card's corner (design §5), shown when the card is awake. */
  scene?: SceneName;
}

export function buildRecapCards(
  stats: WrappedStats,
  t: ReturnType<typeof useTranslations<"Replay">>,
  format: ReturnType<typeof useFormatter>,
  extra: {
    kindName: (id: ProjectKind) => string;
    personaName: string | null;
    tone: (id: WrappedStats["portrait"]["timeTone"]) => string;
    quiet: string;
  },
): RecapCard[] {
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
  const cards: RecapCard[] = [];
  const add = (card: RecapCard) => cards.push(card);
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
