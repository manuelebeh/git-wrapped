// Chapters of the story (docs/design.md §2): each sets its key colour and art ramp
// with data-chapter="…" (src/app/globals.css).

export const CHAPTERS = ["activity", "rhythm", "code", "you"] as const;

export type Chapter = (typeof CHAPTERS)[number];

/** Key colours (docs/design.md §2): the four chapter keys and the extra persona keys. */
export const KEYS = [
  "green",
  "cyan",
  "amber",
  "pink",
  "lilac",
  "coral",
] as const;

export type Key = (typeof KEYS)[number];

/**
 * The colours as values, for what cannot read the CSS variables of globals.css: the share
 * card image (next/og). Kept equal to the CSS by design.test.ts.
 */
export const COLOURS = {
  ground: "#0a0b1e",
  white: "#ffffff",
  green: "#6cf0a0",
  cyan: "#78c8ff",
  amber: "#ffb36b",
  pink: "#ff92c9",
  lilac: "#b5a3ff",
  coral: "#ff9c7d",
} as const satisfies Record<Key | "ground" | "white", string>;
