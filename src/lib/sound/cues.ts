// The cues of the story (docs/design.md §8): few, and each on a moment that matters.
// Synthesised from the pack's instruments, or a recording when the pack names one.

import type { Cue } from "./packs";
import { bell, gain, glide, kick, noise, type Rig, sweep } from "./synth";
import { type Chord, hz, KEY_CHORDS, PENTATONIC, tickNote } from "./theory";

export interface CueOptions {
  /** Seconds from now. */
  delay?: number;
  /** A count's progress, 0 to 1 (tick). */
  progress?: number;
  /** A rank, from 0 (pop). */
  index?: number;
  /** Length in seconds (warp, riser). */
  length?: number;
  /** The persona's key colour (reveal). */
  key?: string;
  /** The chord to ring in (chapter, land). */
  chord?: Chord;
}

const HOME: Chord = KEY_CHORDS.green;

/** Plays a cue at `at` (context time) with the synth. */
export function playCue(rig: Rig, cue: Cue, at: number, options: CueOptions) {
  const dry = { bus: rig.sfx };
  const wet = (amount: number) => ({ bus: rig.sfx, reverb: amount });
  switch (cue) {
    case "warp": {
      const length = options.length ?? 1.6;
      sweep(rig, at, length, 260, 5200, 0.5, wet(0.3), 1.4);
      glide(rig, "sawtooth", 55, 440, at, length, 0.05, wet(0.2), "in");
      glide(rig, "sine", 110, 880, at, length, 0.08, wet(0.2), "in");
      return;
    }
    case "jump": {
      glide(rig, "sine", 120, 34, at, 1.1, 0.9, dry, "out");
      noise(rig, at, 0.9, 0.45, { type: "lowpass", frequency: 1600 }, wet(0.5));
      noise(
        rig,
        at,
        1.6,
        0.12,
        { type: "highpass", frequency: 5000 },
        wet(0.8),
      );
      const shimmer = HOME.tones.map((note) => note + 24);
      shimmer.forEach((note, i) => {
        bell(rig, note, at + 0.05 + i * 0.03, 0.09, 2.8, wet(0.9));
      });
      bell(rig, HOME.bass + 24, at, 0.12, 3.2, wet(0.7));
      return;
    }
    case "chapter": {
      const chord = options.chord ?? HOME;
      sweep(rig, at, 0.8, 7000, 900, 0.2, wet(0.5), 0.9);
      bell(rig, chord.tones[3] + 12, at + 0.08, 0.11, 1.6, wet(0.7));
      return;
    }
    case "tick": {
      bell(rig, tickNote(options.progress ?? 0), at, 0.05, 0.09, wet(0.1));
      return;
    }
    case "land": {
      const chord = options.chord ?? HOME;
      glide(rig, "sine", 160, 60, at, 0.25, 0.35, dry, "out");
      const notes = [chord.tones[0], ...chord.tones].map((n, i) =>
        i === 0 ? n + 12 : n + 24,
      );
      notes.forEach((note, i) => {
        bell(rig, note, at + i * 0.035, 0.07, 1.8, wet(0.6));
      });
      return;
    }
    case "riser": {
      const length = options.length ?? 0.8;
      sweep(rig, at, length, 300, 4500, 0.35, wet(0.3), 1.6);
      glide(rig, "sine", 220, 880, at, length, 0.06, wet(0.3), "in");
      // A snare roll that closes in on the reveal.
      let t = 0;
      while (t < length) {
        const k = t / length;
        noise(
          rig,
          at + t,
          0.05,
          0.05 + 0.22 * k,
          { type: "bandpass", frequency: 1900, q: 0.9 },
          dry,
        );
        t += 0.11 - 0.08 * k;
      }
      return;
    }
    case "reveal": {
      const chord = KEY_CHORDS[options.key ?? "green"] ?? HOME;
      kick(rig, at, 1, rig.sfx);
      glide(
        rig,
        "sine",
        hz(chord.bass - 12) * 1.5,
        hz(chord.bass - 12),
        at,
        1.6,
        0.5,
        dry,
        "out",
      );
      noise(
        rig,
        at,
        1.8,
        0.14,
        { type: "highpass", frequency: 4500 },
        wet(0.8),
      );
      chord.tones.forEach((note, i) => {
        bell(rig, note + 12, at + i * 0.02, 0.09, 2.6, wet(0.8));
      });
      // A sparkle running up the pentatonic.
      PENTATONIC.slice(3, 9).forEach((note, i) => {
        bell(rig, note, at + 0.12 + i * 0.055, 0.035, 0.7, wet(0.6));
      });
      return;
    }
    case "pop": {
      const rank = options.index ?? 0;
      const note = PENTATONIC[(rank * 2) % PENTATONIC.length];
      bell(rig, note - 12, at, 0.16, 0.35, wet(0.4));
      return;
    }
    case "confirm": {
      bell(rig, 81, at, 0.13, 0.4, wet(0.4));
      bell(rig, 86, at + 0.07, 0.13, 0.6, wet(0.4));
      return;
    }
    case "on": {
      bell(rig, 78, at, 0.07, 0.3, wet(0.3));
      bell(rig, 86, at + 0.06, 0.07, 0.5, wet(0.3));
      return;
    }
    case "count":
    case "persona":
    case "step":
      return;
  }
}

/** Plays a recording in place of a cue; ticks and pops are pitched like the synth's. */
export function playFile(
  rig: Rig,
  buffer: AudioBuffer,
  cue: Cue,
  at: number,
  options: CueOptions,
) {
  const source = rig.ctx.createBufferSource();
  source.buffer = buffer;
  if (cue === "tick") {
    source.playbackRate.value =
      2 ** ((tickNote(options.progress ?? 0) - 74) / 12);
  } else if (cue === "pop") {
    source.playbackRate.value = 2 ** (((options.index ?? 0) * 2) / 12);
  }
  source.connect(gain(rig.ctx, cue === "step" ? 0.2 : 0.8)).connect(rig.sfx);
  source.start(at);
  if (cue === "persona") source.stop(at + 3.99);
  return source;
}
