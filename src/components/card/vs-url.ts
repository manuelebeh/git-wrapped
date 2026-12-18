import { isSkyHue, type SkyHue } from "@/lib/design/sky";
import { VS_CARD_VERSION } from "./card-version";
import type { VsFormat } from "./vs-content";

// The URL of a head to head card. The query string holds only the colour and the card version,
// in that order, so each card has one URL and one entry in the CDN.

const DEFAULT_HUE: SkyHue = "blue";

export function vsCardPath(
  locale: string,
  left: string,
  right: string,
  format: VsFormat,
  hue: SkyHue = DEFAULT_HUE,
): string {
  return `/api/og/${locale}/vs/${left}/${right}/${format}?${vsCardSearch(hue)}`;
}

function vsCardSearch(hue: SkyHue): string {
  return `hue=${hue}&v=${VS_CARD_VERSION}`;
}

/**
 * The colour a card request asks for, and the canonical query string when the request's is not
 * it (another parameter, an unknown colour, an old version): the route redirects there instead
 * of drawing, and caching, one more copy of the same card.
 */
export function readVsCardSearch(search: URLSearchParams): {
  hue: SkyHue;
  canonical: string | null;
} {
  const requested = search.get("hue");
  const hue = isSkyHue(requested) ? requested : DEFAULT_HUE;
  const canonical = vsCardSearch(hue);
  return {
    hue,
    canonical: search.toString() === canonical ? null : canonical,
  };
}
