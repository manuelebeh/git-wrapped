// The music of the story, as data (docs/design.md §8): pure, so it is unit tested without a
// browser. Everything is in D major, so a chapter change never sounds like a wrong note.

import type { Chapter } from "../design/chapters";

/** MIDI note number to frequency in Hz (A4 = 69 = 440 Hz). */
export function hz(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

export interface Chord {
  /** The bass note (MIDI). */
  bass: number;
  /** The pad voicing, four notes around the middle (MIDI). */
  tones: readonly number[];
}

// One bar per chord, four chords per chapter, looped while the chapter lasts.
const D_MAJ9: Chord = { bass: 50, tones: [54, 57, 61, 64] };
const B_MIN9: Chord = { bass: 47, tones: [54, 57, 61, 62] };
const G_MAJ7: Chord = { bass: 43, tones: [55, 59, 62, 66] };
const A_SUS: Chord = { bass: 45, tones: [57, 62, 64, 69] };
const E_MIN9: Chord = { bass: 40, tones: [55, 59, 62, 66] };
const G_MAJ9: Chord = { bass: 43, tones: [57, 59, 62, 66] };
const D_OVER_FS: Chord = { bass: 42, tones: [57, 62, 64, 66] };
const A_MAJ: Chord = { bass: 45, tones: [57, 61, 64, 69] };
const A_SIX: Chord = { bass: 45, tones: [54, 57, 61, 64] };
const FS_MIN7: Chord = { bass: 42, tones: [57, 61, 64, 66] };
const G_ADD9: Chord = { bass: 43, tones: [55, 57, 62, 67] };
const B_MIN7: Chord = { bass: 47, tones: [57, 62, 66, 69] };

/** The progression of each chapter, plus the outro that holds the home chord. */
export const PROGRESSIONS: Record<Chapter | "outro", readonly Chord[]> = {
  // Opening: wide and bright, I – vi – IV – V.
  activity: [D_MAJ9, B_MIN9, G_MAJ7, A_SUS],
  // Rhythm: starts away from home, ii – IV – I/3 – V.
  rhythm: [E_MIN9, G_MAJ9, D_OVER_FS, A_MAJ],
  // Code: warmer, IV – V – iii – vi.
  code: [G_MAJ9, A_SIX, FS_MIN7, B_MIN9],
  // You: the lift, IV – V – vi – I.
  you: [G_ADD9, A_MAJ, B_MIN7, D_MAJ9],
  outro: [D_MAJ9, D_MAJ9, G_MAJ9, D_MAJ9],
};

/** The D major pentatonic from D5 up two octaves: bells and ticks pick from it. */
export const PENTATONIC = [74, 76, 78, 81, 83, 86, 88, 90, 93, 95, 98] as const;

/**
 * How full the music is on each slide, 0 to 1: the layers come in as it grows (pad, then
 * arpeggio and bass, then hats, then kick). The persona slide starts almost empty: the
 * reveal brings the full band in.
 */
const INTENSITY: Record<string, number> = {
  intro: 0.3,
  total: 0.45,
  breakdown: 0.5,
  heatmap: 0.55,
  rhythm: 0.7,
  time: 0.7,
  languages: 0.8,
  repositories: 0.8,
  obsession: 0.85,
  kinds: 0.8,
  origin: 0.8,
  trophies: 0.85,
  persona: 0.12,
  summary: 0.5,
  quiet: 0.25,
};

const CHAPTER_INTENSITY: Record<Chapter, number> = {
  activity: 0.5,
  rhythm: 0.7,
  code: 0.8,
  you: 0.85,
};

export function slideIntensity(id: string, chapter: Chapter): number {
  return INTENSITY[id] ?? CHAPTER_INTENSITY[chapter];
}

/** The section the music plays on a slide: the summary resolves to the outro. */
export function slideSection(id: string, chapter: Chapter): Chapter | "outro" {
  return id === "summary" ? "outro" : chapter;
}

/** Thresholds at which each layer of the band comes in. */
export const LAYERS = {
  arp: 0.2,
  bass: 0.35,
  /** The arpeggio doubles to sixteenths. */
  busyArp: 0.6,
  hats: 0.6,
  kick: 0.75,
  /** Four on the floor instead of beats 1 and 3. */
  drive: 0.95,
} as const;

/** Arpeggio steps (sixteenths of a bar) and which chord tone they play, by density. */
export function arpNote(
  chord: Chord,
  step: number,
  busy: boolean,
): number | null {
  const plays = busy
    ? [0, 2, 3, 5, 6, 8, 10, 11, 13, 14].includes(step)
    : step % 2 === 0;
  if (!plays) return null;
  // Up and down over the chord an octave above the pad: 0 1 2 3 2 1 …
  const order = [0, 1, 2, 3, 2, 1];
  const index = order[Math.floor(step / (busy ? 1 : 2)) % order.length];
  return chord.tones[index] + 12;
}

/**
 * The tick of a count (design §6): `progress` 0 to 1 climbs the pentatonic, so the number
 * sounds like it is going up.
 */
export function tickNote(progress: number): number {
  const p = Math.min(Math.max(progress, 0), 1);
  return PENTATONIC[Math.round(p * (PENTATONIC.length - 4))];
}

/**
 * How many ticks a count plays: one per whole number for small counts, at most 22, so a
 * count of 3 ticks three times and a count of 4,000 never rattles.
 */
export function tickCount(value: number): number {
  return Math.max(0, Math.min(Math.round(value), 22));
}

/** The tick index reached at `shown` out of `value` (both whole or not), from 0 to tickCount. */
export function tickReached(shown: number, value: number): number {
  if (value <= 0) return 0;
  return Math.floor((Math.min(shown, value) / value) * tickCount(value));
}

/** The reveal chord of each persona key: the colour of the persona, in sound. */
export const KEY_CHORDS: Record<string, Chord> = {
  green: D_MAJ9,
  cyan: A_SIX, // bright
  amber: G_MAJ9, // warm
  pink: { bass: 47, tones: [59, 62, 66, 69] }, // B min7, tender
  lilac: { bass: 40, tones: [59, 62, 66, 67] }, // E min9 without root, dreamy
  coral: { bass: 43, tones: [59, 62, 67, 69] }, // G add9, bold
};
