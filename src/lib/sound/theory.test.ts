import { describe, expect, it } from "vitest";
import { CHAPTERS } from "../design/chapters";
import { PACKS } from "./packs";
import {
  arpNote,
  hz,
  KEY_CHORDS,
  PENTATONIC,
  PROGRESSIONS,
  slideIntensity,
  slideSection,
  tickCount,
  tickNote,
  tickReached,
} from "./theory";

// D major: D E F# G A B C#.
const D_MAJOR = new Set([2, 4, 6, 7, 9, 11, 1]);
const inKey = (midi: number) => D_MAJOR.has(midi % 12);

describe("sound theory", () => {
  it("tunes A4 to 440 Hz", () => {
    expect(hz(69)).toBe(440);
    expect(hz(81)).toBeCloseTo(880);
  });

  it("keeps every chord of the score and the reveals in D major", () => {
    const chords = [
      ...Object.values(PROGRESSIONS).flat(),
      ...Object.values(KEY_CHORDS),
    ];
    for (const chord of chords) {
      expect(inKey(chord.bass)).toBe(true);
      expect(chord.tones.every(inKey)).toBe(true);
    }
    expect(PENTATONIC.every(inKey)).toBe(true);
  });

  it("has a progression for every chapter, and a reveal chord for every key", () => {
    for (const chapter of CHAPTERS)
      expect(PROGRESSIONS[chapter]).toHaveLength(4);
    for (const key of ["green", "cyan", "amber", "pink", "lilac", "coral"]) {
      expect(KEY_CHORDS[key]).toBeDefined();
    }
  });

  it("climbs the scale as a count goes up", () => {
    const notes = [0, 0.25, 0.5, 0.75, 1].map(tickNote);
    expect(notes).toEqual([...notes].sort((a, b) => a - b));
    expect(notes[0]).toBeLessThan(notes[4]);
    expect(tickNote(-1)).toBe(tickNote(0));
    expect(tickNote(2)).toBe(tickNote(1));
  });

  it("ticks once per number for small counts and caps big ones", () => {
    expect(tickCount(0)).toBe(0);
    expect(tickCount(3)).toBe(3);
    expect(tickCount(4000)).toBe(22);
    expect(tickReached(0, 4000)).toBe(0);
    expect(tickReached(2000, 4000)).toBe(11);
    expect(tickReached(4000, 4000)).toBe(22);
    expect(tickReached(5, 0)).toBe(0);
  });

  it("plays eighths when calm and sixteenths when busy", () => {
    const chord = PROGRESSIONS.activity[0];
    const calm = Array.from({ length: 16 }, (_, s) => arpNote(chord, s, false));
    const busy = Array.from({ length: 16 }, (_, s) => arpNote(chord, s, true));
    expect(calm.filter((n) => n !== null)).toHaveLength(8);
    expect(busy.filter((n) => n !== null)).toHaveLength(10);
    expect(calm[0]).toBe(chord.tones[0] + 12);
  });

  it("drops the music before the persona and resolves on the summary", () => {
    expect(slideIntensity("persona", "you")).toBeLessThan(0.2);
    expect(slideIntensity("rhythm", "rhythm")).toBeGreaterThan(
      slideIntensity("intro", "activity"),
    );
    expect(slideIntensity("unknown", "code")).toBe(0.8);
    expect(slideSection("summary", "you")).toBe("outro");
    expect(slideSection("total", "activity")).toBe("activity");
  });

  it("gives every pack a tempo and the default pack music", () => {
    for (const pack of Object.values(PACKS))
      expect(pack.tempo).toBeGreaterThan(60);
    expect(PACKS.nebula.music).toBe(true);
    expect(PACKS.minimal.music).toBe(false);
  });
});
