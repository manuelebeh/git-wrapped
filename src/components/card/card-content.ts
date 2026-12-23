import type { createFormatter, createTranslator } from "next-intl";
import { ASSET_MARKUP, plain } from "@/components/story/InlineAsset";
import { COLOURS } from "@/lib/design/chapters";
import type { PersonaId, WrappedStats } from "@/lib/stats/types";
import { PERSONA_KEYS } from "../persona/personas";
import { cardNumber } from "./card-number";

// What the share card shows (US-13, US-14), as plain data: the layout is in ShareCard.tsx.
// Provisional: the content and the look of the card are to be designed (#43).

type Translator = ReturnType<typeof createTranslator>;
type Formatter = ReturnType<typeof createFormatter>;

export interface CardNumber {
  value: string;
  label: string;
}

export interface CardContent {
  login: string;
  /** "2025 in code", or "so far" for the current year. */
  eyebrow: string;
  /** The card's key colour. */
  ink: string;
  /** null for the empty year (US-14). */
  persona: { id: PersonaId; label: string; name: string } | null;
  /** The empty year's headline, without markup. */
  quiet: string | null;
  /** 2 or 3 key numbers; none for the empty year. */
  numbers: CardNumber[];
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
      numbers: [],
    };
  }

  const numbers: CardNumber[] = [
    {
      value: cardNumber(format, stats.totals.contributions),
      label: t("Card.contributions", { count: stats.totals.contributions }),
    },
  ];
  const streak = stats.rhythm.longestStreak;
  if (streak) {
    numbers.push({
      value: cardNumber(format, streak.days),
      label: t("Card.streak", { count: streak.days }),
    });
  }
  const language = stats.languages.top[0];
  if (language) {
    numbers.push({ value: language.name, label: t("Card.language") });
  }

  return {
    ...base,
    ink: COLOURS[PERSONA_KEYS[persona.id]],
    persona: {
      id: persona.id,
      label: t("Card.persona"),
      name: t(`Slides.persona.names.${persona.id}`),
    },
    quiet: null,
    numbers,
  };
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
