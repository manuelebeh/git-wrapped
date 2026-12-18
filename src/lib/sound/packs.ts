// Sound packs (docs/design.md §8): the same cues and the same score, played by different
// instruments. To change a sound, change its pack here; to use a recording instead of the
// synth, put the file in public/sounds/ and name it in `files`.

export const CUES = [
  /** The opening sequence's build to the jump (1.6 s). */
  "warp",
  /** The jump: impact and a shimmer. */
  "jump",
  /** A new chapter: the line of light crossing the frame. */
  "chapter",
  /** One step of a count (pitched by its progress). */
  "tick",
  /** A count lands on its number. */
  "land",
  /** The persona build-up. */
  "riser",
  /** The persona appears (chord in the persona's key). */
  "reveal",
  /** One trophy appears (pitched by its rank). */
  "pop",
  /** A link copied or shared. */
  "confirm",
  /** Sound turned on: the only feedback a mute button can give. */
  "on",
  /** A number counting up. A recording, stopped if the slide goes away. */
  "count",
  /** The persona page, in place of the roll and the reveal chord. */
  "persona",
  /** The previous and next arrows. */
  "step",
] as const;

export type Cue = (typeof CUES)[number];

export interface Pack {
  id: string;
  /** Beats per minute of the score. */
  tempo: number;
  /** Plays the generated score; false keeps the cues only. */
  music: boolean;
  /** Waveforms of the score's instruments. */
  pad: OscillatorType;
  arp: OscillatorType;
  bass: OscillatorType;
  /** Waveform of bells, ticks and pops. */
  bell: OscillatorType;
  /** Low-pass cutoff of the pad, in Hz, at full intensity. */
  padCutoff: number;
  /** Seconds a pluck rings. */
  pluckDecay: number;
  /** How much of everything goes to the reverb, 0 to 1. */
  space: number;
  /** Recordings that replace a synth cue, served from public/sounds/ (e.g. "/sounds/jump.ogg"). */
  files?: Partial<Record<Cue, string>>;
  /** A recorded loop that replaces the generated score. */
  musicFile?: string;
}

/** Recordings shared by every pack, served from public/sounds/. */
const RECORDINGS = {
  count: "/sounds/digital-counter.wav",
  persona: "/sounds/gaming.wav",
  step: "/sounds/button-select.wav",
} as const;

export const PACKS = {
  /** Default: glassy bells and a soft synth band under a big sky. */
  nebula: {
    id: "nebula",
    tempo: 92,
    music: true,
    pad: "sawtooth",
    arp: "triangle",
    bass: "sine",
    bell: "sine",
    padCutoff: 1400,
    pluckDecay: 0.45,
    space: 0.55,
    files: RECORDINGS,
  },
  /** Chiptune: square waves, faster, drier. */
  arcade: {
    id: "arcade",
    tempo: 116,
    music: true,
    pad: "square",
    arp: "square",
    bass: "triangle",
    bell: "square",
    padCutoff: 2200,
    pluckDecay: 0.18,
    space: 0.2,
    files: RECORDINGS,
  },
  /** Cues only, no music. */
  minimal: {
    id: "minimal",
    tempo: 92,
    music: false,
    pad: "sine",
    arp: "sine",
    bass: "sine",
    bell: "sine",
    padCutoff: 1000,
    pluckDecay: 0.3,
    space: 0.4,
    files: RECORDINGS,
  },
} as const satisfies Record<string, Pack>;

export type PackId = keyof typeof PACKS;

export const DEFAULT_PACK: PackId = "nebula";

export function isPackId(value: unknown): value is PackId {
  return typeof value === "string" && Object.hasOwn(PACKS, value);
}
