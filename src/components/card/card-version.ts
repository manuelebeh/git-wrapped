/**
 * Added to the card's URL (?v=). The image is cached for an hour by browsers and the CDN:
 * raise it when the card's look changes, so nobody keeps the old one.
 */
export const CARD_VERSION = 4;

/** The same, for the head to head card (/api/og/{locale}/vs/…). */
export const VS_CARD_VERSION = 3;
