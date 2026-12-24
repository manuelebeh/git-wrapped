import { isSkyHue, type SkyHue } from "@/lib/design/sky";
import { CARD_VERSION } from "./card-version";

// The URL of a share card. Like the head to head's (vs-url.ts), its query string holds only what
// changes the picture, in a fixed order: one URL and one CDN entry per card.

/** The story format's cards, in the order shown (design §13). */
export const CARD_KINDS = ["year", "highlights", "persona"] as const;

export type CardKind = (typeof CARD_KINDS)[number];

/** The background each card starts with. */
export const DEFAULT_CARD_HUES: Record<CardKind, SkyHue> = {
  year: "violet",
  highlights: "ember",
  persona: "teal",
};

export function cardPath(
  locale: string,
  login: string,
  year: number,
  format: "story" | "link",
  hue: SkyHue = DEFAULT_CARD_HUES.year,
  card: CardKind = "year",
): string {
  return `/api/og/${locale}/${login}/${year}/${format}?${cardSearch(format, hue, card)}`;
}

// The link preview is one picture: only the story format has several cards.
function cardSearch(format: string, hue: SkyHue, card: CardKind): string {
  const query = `hue=${hue}&v=${CARD_VERSION}`;
  return format === "story" ? `card=${card}&${query}` : query;
}

function isCardKind(value: string | null): value is CardKind {
  return (CARD_KINDS as readonly string[]).includes(value ?? "");
}

/**
 * The card and the colour a request asks for, and the canonical query string when the request's
 * is not it (another parameter, an unknown colour, an old version): the route redirects there
 * instead of drawing, and caching, one more copy of the same card.
 */
export function readCardSearch(
  search: URLSearchParams,
  format: "story" | "link",
): {
  card: CardKind;
  hue: SkyHue;
  canonical: string | null;
} {
  const kind = search.get("card");
  const card = format === "story" && isCardKind(kind) ? kind : "year";
  const requested = search.get("hue");
  const hue = isSkyHue(requested) ? requested : DEFAULT_CARD_HUES[card];
  const canonical = cardSearch(format, hue, card);
  return {
    card,
    hue,
    canonical: search.toString() === canonical ? null : canonical,
  };
}
