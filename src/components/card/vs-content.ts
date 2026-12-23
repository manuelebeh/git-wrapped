import type { createFormatter, createTranslator } from "next-intl";
import { COLOURS } from "@/lib/design/chapters";
import type { SkyHue } from "@/lib/design/sky";
import {
  compareWrapped,
  type VsMetricId,
  type VsSide,
} from "@/lib/stats/compare";
import type { WrappedStats } from "@/lib/stats/types";
import { cardNumber } from "./card-number";

// What the head to head card shows, as plain data: the layout is in VsShareCard.tsx.

type Translator = ReturnType<typeof createTranslator>;
type Formatter = ReturnType<typeof createFormatter>;

export const VS_FORMATS = {
  /** Stories. */
  story: { width: 1080, height: 1920 },
  /** Feeds. */
  square: { width: 1080, height: 1080 },
  /** Posts: the card standing on the year. */
  wide: { width: 1440, height: 1080 },
  /** Link previews (og:image): the 1.91:1 that X, LinkedIn and Facebook show uncropped. */
  link: { width: 1200, height: 630 },
} as const;

export type VsFormat = keyof typeof VS_FORMATS;

/** The card's ink for each sky colour (docs/design.md §2 keys). */
export const HUE_INK: Record<SkyHue, string> = {
  violet: COLOURS.lilac,
  blue: COLOURS.cyan,
  magenta: COLOURS.pink,
  teal: COLOURS.green,
  ember: COLOURS.amber,
};

export interface VsCardSide {
  login: string;
  avatar: string | null;
}

export interface VsCardRow {
  id: VsMetricId;
  label: string;
  left: string;
  right: string;
  /** 0 to 1: the left share of the bar. */
  leftShare: number;
  winner: VsSide;
}

export interface VsCardContent {
  year: number;
  ink: string;
  left: VsCardSide;
  right: VsCardSide;
  winner: VsSide;
  eyebrow: string;
  winnerBadge: string;
  vsMark: string;
  headline: string;
  score: string;
  rows: VsCardRow[];
  info: { id: string; label: string; left: string; right: string }[];
  brand: string;
}

export function vsCardContent(
  left: WrappedStats,
  right: WrappedStats,
  avatars: { left: string | null; right: string | null },
  t: Translator,
  format: Formatter,
  hue: SkyHue,
): VsCardContent {
  const comparison = compareWrapped(left, right);
  const { winner, leftWins, rightWins } = comparison;
  const value = (id: VsMetricId, count: number) =>
    id === "streak"
      ? t("Vs.streakValue", { count })
      : cardNumber(format, count);
  const month = (index: number | null) =>
    index === null
      ? t("Vs.none")
      : format.dateTime(new Date(Date.UTC(2023, index, 1)), {
          month: "long",
          timeZone: "UTC",
        });
  const year = left.year;

  return {
    year,
    ink: HUE_INK[hue],
    left: { login: left.username, avatar: avatars.left },
    right: { login: right.username, avatar: avatars.right },
    winner,
    eyebrow: t("Vs.eyebrow", { year }),
    winnerBadge: t("Vs.winnerBadge"),
    vsMark: t("Vs.vsMark"),
    headline:
      winner === "tie"
        ? t("Vs.headlineTie")
        : t("Vs.headlineWin", {
            login: (winner === "left" ? left : right).username,
          }),
    // Left then right, like the page's score (not the winner's first).
    score: t("Vs.score", { left: leftWins, right: rightWins }),
    rows: comparison.metrics.map((row) => ({
      id: row.id,
      label: t(`Vs.metrics.${row.id}` as "Vs.metrics.commits"),
      left: value(row.id, row.left),
      right: value(row.id, row.right),
      leftShare: row.leftShare,
      winner: row.winner,
    })),
    info: [
      {
        id: "busiestMonth",
        label: t("Vs.info.busiestMonth"),
        left: month(comparison.busiestMonth.left),
        right: month(comparison.busiestMonth.right),
      },
      {
        id: "topLanguage",
        label: t("Vs.info.topLanguage"),
        left: comparison.topLanguage.left ?? t("Vs.none"),
        right: comparison.topLanguage.right ?? t("Vs.none"),
      },
    ],
    brand: t("Card.brand"),
  };
}
