import type { createFormatter, createTranslator } from "next-intl";
import { ASSET_MARKUP, plain } from "@/components/story/InlineAsset";
import {
  heatmapMonths,
  levelOf,
  levelThresholds,
} from "@/components/story/slides/heatmap";
import { COLOURS } from "@/lib/design/chapters";
import { shortRepoName } from "@/lib/stats/portrait";
import type { PersonaId, WrappedStats } from "@/lib/stats/types";
import { PERSONA_KEYS, personaLineValues } from "../persona/personas";
import { cardNumber } from "./card-number";
import type { CardKind } from "./card-url";

// What the share card shows (US-13, US-14), as plain data: the layout is in ShareCard.tsx.
// Values and layouts: docs/design.md §13.

type Translator = ReturnType<typeof createTranslator>;
type Formatter = ReturnType<typeof createFormatter>;

export interface CardNumber {
  value: string;
  label: string;
}

/** A labelled piece of one of the story's cards. */
export interface CardBlock {
  label: string;
  /** One large value, or a `sentence`. */
  value?: string;
  /** A ranked list, instead of a value. */
  items?: string[];
  note?: string;
  /** Across both columns. */
  wide?: boolean;
  sentence?: boolean;
}

export interface CardPage {
  kind: CardKind;
  title: string;
  blocks: CardBlock[];
}

export interface CardMonth {
  label: string;
  /** Week of the month by weekday; level 0 (none) to 4, -1 for a day to come. */
  cells: { column: number; row: number; level: number }[];
}

export interface CardContent {
  login: string;
  /** "2025 in code", or "so far" for the current year. */
  eyebrow: string;
  /** The persona's key colour, for its shapes. */
  ink: string;
  /** null for the empty year (US-14). */
  persona: { id: PersonaId; label: string; name: string } | null;
  /** The empty year's headline, without markup. */
  quiet: string | null;
  /** The year's contributions; null for the empty year. */
  total: CardNumber | null;
  /** At most 6 numbers, the ones that are not zero, most telling first. */
  numbers: CardNumber[];
  /** The year's days by week: 0 (none) to 4, -1 for a day to come; null for the empty year. */
  heatmap: (number | null)[][] | null;
  /** The story format's cards, those with enough to show; a single one for the empty year. */
  pages: CardPage[];
  /** The year by month, for the highlights card. */
  months: CardMonth[];
  brand: string;
}

export function cardContent(
  stats: WrappedStats,
  t: Translator,
  format: Formatter,
): CardContent {
  const progress = stats.inProgress ? "yes" : "no";
  const base = {
    login: stats.username,
    eyebrow: t("Slides.intro.eyebrow", { year: stats.year, progress }),
    brand: t("Card.brand"),
  };
  const persona = stats.persona;
  if (stats.totals.contributions === 0 || !persona) {
    return {
      ...base,
      ink: COLOURS.white,
      persona: null,
      quiet: t.markup("Slides.quiet.headline", {
        year: stats.year,
        progress,
        data: (chunks) => chunks,
      }),
      total: null,
      numbers: [],
      heatmap: null,
      pages: [{ kind: "year", title: t("Card.titles.year"), blocks: [] }],
      months: [],
    };
  }

  const { contributions } = stats.totals;
  return {
    ...base,
    ink: COLOURS[PERSONA_KEYS[persona.id]],
    persona: {
      id: persona.id,
      label: t("Card.persona"),
      name: t(`Slides.persona.names.${persona.id}`),
    },
    quiet: null,
    total: {
      value: cardNumber(format, contributions),
      label: t("Card.contributions", { count: contributions }),
    },
    numbers: cardNumbers(stats, t, format),
    heatmap: yearWeeks(stats.year, stats.rhythm.calendar),
    pages: cardPages(stats, persona.id, t, format),
    months: cardMonths(stats.year, stats.rhythm.calendar, format),
  };
}

/** What each of the story's cards is called and says, for the buttons and screen readers. */
export function cardPreviews(
  content: CardContent,
): { kind: CardKind; title: string; alt: string }[] {
  return content.pages.map(({ kind, title, blocks }) => ({
    kind,
    title,
    alt: `${[
      title,
      `@${content.login}`,
      content.eyebrow,
      ...(content.quiet ? [content.quiet] : []),
      ...blocks.map(
        ({ label, value, items, note }) =>
          `${label}: ${items?.join(", ") ?? value}${note ? `, ${note}` : ""}`,
      ),
    ].join(". ")}.`,
  }));
}

/** Intl puts narrow and thin spaces in numbers and ranges, which the card's fonts lack. */
const drawable = (value: string) => value.replace(/[\u2009\u202f]/g, "\u00a0");

const capitalised = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1);

// A month or weekday name comes from a date that has it: 2023 starts on a Sunday.
const monthName = (
  format: Formatter,
  month: number,
  length: "long" | "short",
) =>
  capitalised(
    format.dateTime(new Date(Date.UTC(2023, month, 1)), {
      month: length,
      timeZone: "UTC",
    }),
  );

const weekdayName = (format: Formatter, day: number) =>
  capitalised(
    format.dateTime(new Date(Date.UTC(2023, 0, 1 + day)), {
      weekday: "long",
      timeZone: "UTC",
    }),
  );

const activeDays = (stats: WrappedStats) =>
  stats.rhythm.calendar.filter((day) => day.count > 0).length;

/** The story's three cards (design §13): the year, its highlights, then the persona. */
function cardPages(
  stats: WrappedStats,
  persona: PersonaId,
  t: Translator,
  format: Formatter,
): CardPage[] {
  const { totals, rhythm, portrait } = stats;
  const say = (key: string, values: Record<string, string | number>) =>
    drawable(t(key, values));
  const fact = (label: string, value: number, note?: string): CardBlock[] =>
    value > 0
      ? [{ label: t(label), value: cardNumber(format, value), note }]
      : [];
  const list = (label: string, items: string[]): CardBlock[] =>
    items.length > 0 ? [{ label: t(label), items }] : [];
  // A card's column is narrow: the name alone, the owner only to tell two of them apart.
  const bare = (nameWithOwner: string) =>
    nameWithOwner.slice(nameWithOwner.indexOf("/") + 1);
  const repositories = (names: string[]) =>
    names.map((name) =>
      names.filter((other) => bare(other) === bare(name)).length > 1
        ? shortRepoName(name, stats.username)
        : bare(name),
    );
  const page = (kind: CardKind, blocks: CardBlock[]): CardPage => ({
    kind,
    title: t(`Card.titles.${kind}`),
    blocks,
  });

  const year = [
    ...list(
      "Card.topLanguages",
      stats.languages.top.map((language) => language.name),
    ),
    ...list(
      "Card.topRepositories",
      repositories(stats.topRepositories.map((top) => top.nameWithOwner)),
    ),
    ...fact("Replay.contributionsLabel", totals.contributions),
    ...fact("Replay.commitsLabel", totals.commits),
  ];

  const highlights: CardBlock[] = [];
  const project = portrait.longestProject;
  if (project) {
    highlights.push({
      label: t("Card.favouriteRepository"),
      value: bare(project.nameWithOwner),
      note: say("Replay.commits", { count: project.commits }),
      wide: true,
    });
  }
  const streak = rhythm.longestStreak;
  if (streak) {
    highlights.push({
      label: t("Replay.streakLabel"),
      value: say("Card.days", { count: streak.days }),
      note:
        streak.days > 1
          ? drawable(
              format.dateTimeRange(
                new Date(streak.start),
                new Date(streak.end),
                {
                  day: "numeric",
                  month: "short",
                  timeZone: "UTC",
                },
              ),
            )
          : undefined,
    });
  }
  const month = rhythm.busiestMonth;
  if (month !== null) {
    const contributions = rhythm.calendar
      .filter((day) => new Date(day.date).getUTCMonth() === month)
      .reduce((sum, day) => sum + day.count, 0);
    highlights.push({
      label: t("Replay.monthLabel"),
      value: monthName(format, month, "long"),
      note: say("Replay.contributions", { count: contributions }),
    });
  }
  if (rhythm.busiestWeekday !== null) {
    highlights.push({
      label: t("Card.favouriteDay"),
      value: weekdayName(format, rhythm.busiestWeekday),
    });
  }
  // A single highlight would leave the card mostly empty.
  const enough = highlights.length > 1;
  const days = activeDays(stats);
  highlights.push({
    label: capitalised(t("Card.activeDays", { count: days })),
    value: cardNumber(format, days),
  });

  const line = stats.persona
    ? t.markup(`Slides.persona.lines.${persona}`, {
        ...personaLineValues(stats.persona, stats, format),
        data: (chunks) => chunks,
      })
    : "";
  const you: CardBlock[] = [
    {
      label: t("Card.persona"),
      value: t(`Slides.persona.names.${persona}`),
      wide: true,
    },
    ...[
      ...fact("Replay.pullsLabel", totals.pullRequests),
      ...fact("Replay.reviewsLabel", totals.reviews),
      ...fact("Card.starsLabel", stats.topStars ?? 0, t("Card.starsNote")),
      ...fact("Replay.issuesLabel", totals.issues),
    ].slice(0, 2),
    {
      label: t("Card.why"),
      value: drawable(line),
      wide: true,
      sentence: true,
    },
  ];

  return [
    page("year", year),
    ...(enough ? [page("highlights", highlights)] : []),
    page("persona", you),
  ];
}

/** The twelve months of the year, each a small grid like the heatmap slide's. */
function cardMonths(
  year: number,
  calendar: WrappedStats["rhythm"]["calendar"],
  format: Formatter,
): CardMonth[] {
  const counts = new Map(calendar.map((day) => [day.date, day.count]));
  const last = calendar.at(-1)?.date ?? "";
  const length = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000;
  const days = Array.from({ length }, (_, i) => {
    const date = new Date(Date.UTC(year, 0, 1 + i)).toISOString().slice(0, 10);
    return { date, count: counts.get(date) ?? 0 };
  });
  const ahead = new Set(
    days.filter((day) => day.date > last).map((day) => day.date),
  );
  return heatmapMonths(days).map(({ month, cells }) => ({
    label: monthName(format, month, "short"),
    cells: cells.map(({ date, column, row, level }) => ({
      column,
      row,
      level: ahead.has(date) ? -1 : level,
    })),
  }));
}

/** The whole year cut into weeks, Monday first; null for the cells outside the year. */
export function yearWeeks(
  year: number,
  calendar: WrappedStats["rhythm"]["calendar"],
): (number | null)[][] {
  const counts = new Map(calendar.map((day) => [day.date, day.count]));
  const thresholds = levelThresholds(calendar.map((day) => day.count));
  const offset = (new Date(Date.UTC(year, 0, 1)).getUTCDay() + 6) % 7;
  const length = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000;
  const days = [
    ...Array<null>(offset).fill(null),
    ...Array.from({ length }, (_, i) => {
      const date = new Date(Date.UTC(year, 0, 1 + i))
        .toISOString()
        .slice(0, 10);
      const count = counts.get(date);
      return count === undefined ? -1 : levelOf(count, thresholds);
    }),
  ];
  return Array.from({ length: Math.ceil(days.length / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, day) => days[week * 7 + day] ?? null),
  );
}

function cardNumbers(
  stats: WrappedStats,
  t: Translator,
  format: Formatter,
): CardNumber[] {
  const { totals, rhythm } = stats;
  const count = (
    key:
      | "commits"
      | "pullRequests"
      | "reviews"
      | "streak"
      | "stars"
      | "activeDays"
      | "issues",
    value: number,
  ) =>
    value > 0
      ? {
          value: cardNumber(format, value),
          label: t(`Card.${key}`, { count: value }),
        }
      : null;
  const date = (key: "busiestMonth" | "busiestDay", name: string | null) =>
    name === null ? null : { value: name, label: t(`Card.${key}`) };

  return [
    count("commits", totals.commits),
    count("pullRequests", totals.pullRequests),
    count("streak", rhythm.longestStreak?.days ?? 0),
    date(
      "busiestMonth",
      rhythm.busiestMonth === null
        ? null
        : monthName(format, rhythm.busiestMonth, "long"),
    ),
    count("stars", stats.topStars ?? 0),
    count("reviews", totals.reviews),
    count("activeDays", activeDays(stats)),
    date(
      "busiestDay",
      rhythm.busiestWeekday === null
        ? null
        : weekdayName(format, rhythm.busiestWeekday),
    ),
    count("issues", totals.issues),
  ]
    .filter((number) => number !== null)
    .slice(0, 6);
}

/** What the card shows when there is no Wrapped to show: unknown user, error, rate limit. */
export function fallbackContent(t: Translator): {
  brand: string;
  tagline: string;
} {
  // The landing's title holds a tag for its inline icon, which a card does not draw.
  const tagline = plain(t.markup("Home.title", ASSET_MARKUP));
  return { brand: t("Card.brand"), tagline };
}
