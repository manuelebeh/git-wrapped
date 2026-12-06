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
