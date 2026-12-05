// Chapters of the story (docs/design.md §2): each sets its key colour and art ramp
// with data-chapter="…" (src/app/globals.css).

export const CHAPTERS = ["activity", "rhythm", "code", "you"] as const;

export type Chapter = (typeof CHAPTERS)[number];
