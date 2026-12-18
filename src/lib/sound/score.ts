// The generated score (docs/design.md §8): a small synth band that follows the story. Each
// chapter has its own progression; the slide sets how many layers play. Steps are scheduled
// a little ahead on the audio clock, so the timing holds even when the page is busy.

import type { Chapter } from "../design/chapters";
import { bassNote, kick, noise, pad, pluck, type Rig } from "./synth";
import { arpNote, LAYERS, PROGRESSIONS } from "./theory";

export type Section = Chapter | "outro";

const STEPS = 16;

export class Score {
  private section: Section = "activity";
  private next: Section = "activity";
  private intensity = 0.3;
  private bar = 0;
  private step = 0;
  private time = 0;
  private readonly stepLength: number;

  constructor(
    private readonly rig: Rig,
    start: number,
  ) {
    this.time = start;
    this.stepLength = 60 / rig.pack.tempo / 4;
  }

  /** The section changes on the next bar, so a chord is never cut in half. */
  setSection(section: Section) {
    this.next = section;
  }

  setIntensity(intensity: number) {
    this.intensity = Math.min(Math.max(intensity, 0), 1);
  }

  /** The whole band comes in on the next sixteenth, on a new bar: the persona's drop. */
  drop(section: Section) {
    this.next = section;
    this.intensity = 1;
    this.step = 0;
  }

  /** Schedules every step that starts before `until` (context time). */
  schedule(until: number) {
    // After a suspended tab, catch up instead of playing every missed step at once.
    const now = this.rig.ctx.currentTime;
    if (this.time < now - 0.05) this.time = now + 0.05;
    while (this.time < until) {
      this.play(this.step, this.time);
      this.time += this.stepLength;
      this.step = (this.step + 1) % STEPS;
      if (this.step === 0) this.bar++;
    }
  }

  private play(step: number, at: number) {
    const rig = this.rig;
    const level = this.intensity;
    if (step === 0 && this.next !== this.section) {
      this.section = this.next;
      this.bar = 0;
    }
    const progression = PROGRESSIONS[this.section];
    const chord = progression[this.bar % progression.length];
    const bar = this.stepLength * STEPS;

    if (step === 0) {
      pad(rig, chord, at, bar, 500 + rig.pack.padCutoff * level, 0.24);
    }
    if (level >= LAYERS.bass && (step === 0 || step === 10)) {
      bassNote(rig, chord.bass - 12, at, this.stepLength * 5, 0.17);
    }
    if (level >= LAYERS.arp) {
      const note = arpNote(chord, step, level >= LAYERS.busyArp);
      if (note !== null) {
        const accent = step % 4 === 0 ? 1 : 0.7;
        pluck(rig, note, at, 0.1 * accent, {
          bus: rig.muffle,
          reverb: 0.3,
          echo: 0.5,
        });
      }
    }
    if (level >= LAYERS.hats && step % 4 === 2) {
      noise(
        rig,
        at,
        0.04,
        0.05,
        { type: "highpass", frequency: 7500 },
        {
          bus: rig.muffle,
        },
      );
    }
    if (level >= LAYERS.drive && step % 2 === 1) {
      noise(
        rig,
        at,
        0.025,
        0.02,
        { type: "highpass", frequency: 9000 },
        {
          bus: rig.muffle,
        },
      );
    }
    const beat = level >= LAYERS.drive ? step % 4 === 0 : step % 8 === 0;
    if (level >= LAYERS.kick && beat) kick(rig, at, 0.55, rig.muffle);
  }
}
