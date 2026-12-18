// The sound of the story (docs/design.md §8): the cues, the score, the mute and the pack.
// One instance for the page; every call is a no-op on the server or before a gesture.

import {
  audible,
  audioContext,
  installAudioUnlock,
  unlockAudio,
  whenRunning,
} from "./context";
import { type CueOptions, playCue, playFile } from "./cues";
import {
  type Cue,
  DEFAULT_PACK,
  isPackId,
  PACKS,
  type Pack,
  type PackId,
} from "./packs";
import { Score, type Section } from "./score";
import { createRig, MUSIC_LEVEL, type Rig } from "./synth";

const ENABLED_KEY = "git-wrapped:sound";
const PACK_KEY = "git-wrapped:sound-pack";
/** Seconds the scheduler looks ahead, and how often it wakes (ms). */
const LOOKAHEAD = 0.15;
const TICK_MS = 30;

let rig: Rig | null = null;
let score: Score | null = null;
let timer: number | null = null;
let loop: AudioBufferSourceNode | null = null;
const files = new Map<string, AudioBuffer>();
const failed = new Set<string>();
/** Clips that must stop when the slide changes or the sound is muted. */
const STOPPABLE = new Set<Cue>(["count", "persona"]);
const clips = new Map<
  Cue,
  { source: AudioBufferSourceNode | null; token: number }
>();
let clipToken = 0;

// What the story asked for, kept so the music starts in the right place after a late unlock.
const wanted = {
  music: false,
  section: "activity" as Section,
  intensity: 0.3,
  muffled: false,
};

let enabled = true;
let packId: PackId = DEFAULT_PACK;
const listeners = new Set<() => void>();

if (typeof window !== "undefined") {
  try {
    enabled = localStorage.getItem(ENABLED_KEY) !== "off";
    // ?sound=arcade tries a pack and keeps it; ?sound=nebula goes back.
    const asked = new URLSearchParams(location.search).get("sound");
    const stored = localStorage.getItem(PACK_KEY);
    if (isPackId(asked)) {
      packId = asked;
      localStorage.setItem(PACK_KEY, asked);
    } else if (isPackId(stored)) packId = stored;
  } catch {
    // Storage blocked: keep the defaults for this visit.
  }
  installAudioUnlock();
  document.addEventListener("visibilitychange", () => {
    const ctx = audioContext();
    if (!ctx) return;
    if (document.hidden) void ctx.suspend();
    else if (ctx.state === "suspended") void ctx.resume();
  });
}

function pack(): Pack {
  return PACKS[packId];
}

/** The rig of the running context, built on first use. */
function desk(): Rig | null {
  const ctx = audioContext();
  if (!ctx || !audible()) return null;
  if (!rig || rig.ctx !== ctx || rig.pack.id !== packId) {
    rig = createRig(ctx, ctx.destination, pack());
    rig.master.gain.value = enabled ? 0.85 : 0;
    void loadFiles(rig);
  }
  return rig;
}

async function loadFiles(target: Rig) {
  const urls = [
    ...Object.values(target.pack.files ?? {}),
    ...(target.pack.musicFile ? [target.pack.musicFile] : []),
  ];
  await Promise.all(
    urls
      .filter((url) => !files.has(url))
      .map(async (url) => {
        try {
          const response = await fetch(url);
          files.set(
            url,
            await target.ctx.decodeAudioData(await response.arrayBuffer()),
          );
        } catch {
          failed.add(url);
        }
      }),
  );
  if (wanted.music && target.pack.musicFile) startMusic();
}

function emit() {
  for (const listener of listeners) listener();
}

export const sound = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  enabled: () => enabled,

  packId: () => packId,

  setEnabled(on: boolean) {
    enabled = on;
    try {
      localStorage.setItem(ENABLED_KEY, on ? "on" : "off");
    } catch {
      // Not remembered: still applies to this visit.
    }
    emit();
    // The button is a gesture: it may be the one that starts the context.
    unlockAudio();
    whenRunning(() => {
      const r = desk();
      if (!r || enabled !== on) return;
      const now = r.ctx.currentTime;
      r.master.gain.cancelScheduledValues(now);
      r.master.gain.setTargetAtTime(on ? 0.85 : 0, now, 0.05);
      if (on) {
        startMusic();
        sound.play("on");
      } else {
        stopMusic(0.1);
        sound.stop("count");
        sound.stop("persona");
      }
    });
  },

  /** Plays a cue now (or after `options.delay` seconds). Dropped if nothing can be heard. */
  play(cue: Cue, options: CueOptions = {}) {
    if (!enabled) return;
    const r = desk();
    if (!r) return;
    const lead = cue === "count" ? 0 : 0.01;
    const at = r.ctx.currentTime + lead + (options.delay ?? 0);
    const url = r.pack.files?.[cue];
    const token = claim(cue);
    const begin = (buffer: AudioBuffer | undefined) => {
      if (token !== null && clips.get(cue)?.token !== token) return;
      if (!buffer) {
        if (token !== null) clips.delete(cue);
        playCue(r, cue, at, options);
        return;
      }
      const source = playFile(r, buffer, cue, at, options);
      if (token !== null) hold(cue, token, source);
    };
    if (!url) {
      begin(undefined);
      return;
    }
    const buffer = files.get(url);
    if (buffer) {
      begin(buffer);
      return;
    }
    if (failed.has(url)) {
      if (token !== null) clips.delete(cue);
      return;
    }
    void loadFiles(r).then(() => begin(files.get(url)));
  },

  /** Stops a count or persona clip still playing. Other cues run out. */
  stop(cue: Cue) {
    const current = clips.get(cue);
    if (!current) return;
    clips.delete(cue);
    try {
      current.source?.stop();
    } catch {
      // Already ended.
    }
  },

  music: {
    /** The story is on screen: the score plays, from the first gesture if not yet. */
    start() {
      wanted.music = true;
      whenRunning(startMusic);
    },
    stop(fade = 1.5) {
      wanted.music = false;
      stopMusic(fade);
    },
    /** The current slide's section and fullness. */
    set(section: Section, intensity: number) {
      wanted.section = section;
      wanted.intensity = intensity;
      score?.setSection(section);
      score?.setIntensity(intensity);
    },
    /** The full band, now: the persona's reveal. */
    drop(section: Section) {
      wanted.section = section;
      wanted.intensity = 1;
      score?.drop(section);
    },
    /** Paused or held: the music goes under water. */
    muffle(on: boolean) {
      if (wanted.muffled === on) return;
      wanted.muffled = on;
      const r = rig;
      if (!r) return;
      const now = r.ctx.currentTime;
      r.muffle.frequency.cancelScheduledValues(now);
      r.muffle.frequency.setTargetAtTime(
        on ? 520 : 18000,
        now,
        on ? 0.08 : 0.15,
      );
    },
  },
};

/** Reserves a stoppable clip. Returns null for cues that play out. */
function claim(cue: Cue): number | null {
  if (!STOPPABLE.has(cue)) return null;
  const token = ++clipToken;
  const previous = clips.get(cue);
  clips.set(cue, { source: null, token });
  try {
    previous?.source?.stop();
  } catch {
    // Already ended.
  }
  return token;
}

function hold(cue: Cue, token: number, source: AudioBufferSourceNode) {
  const current = clips.get(cue);
  if (!current || current.token !== token) {
    try {
      source.stop();
    } catch {
      // Already ended.
    }
    return;
  }
  current.source = source;
  source.onended = () => {
    if (clips.get(cue)?.token === token) clips.delete(cue);
  };
}

function startMusic() {
  if (!enabled || !wanted.music) return;
  const r = desk();
  if (!r) return;
  const now = r.ctx.currentTime;
  r.music.gain.cancelScheduledValues(now);
  r.music.gain.setValueAtTime(r.music.gain.value, now);
  r.music.gain.linearRampToValueAtTime(MUSIC_LEVEL, now + 2);
  r.muffle.frequency.value = wanted.muffled ? 520 : 18000;

  const recorded = r.pack.musicFile ? files.get(r.pack.musicFile) : undefined;
  if (recorded) {
    if (loop) return;
    loop = r.ctx.createBufferSource();
    loop.buffer = recorded;
    loop.loop = true;
    loop.connect(r.muffle);
    loop.start();
    return;
  }
  if (!r.pack.music || timer !== null) return;
  score = new Score(r, now + 0.05);
  score.setSection(wanted.section);
  score.setIntensity(wanted.intensity);
  const run = () => {
    const ctx = audioContext();
    if (ctx && score) score.schedule(ctx.currentTime + LOOKAHEAD);
  };
  run();
  timer = window.setInterval(run, TICK_MS);
}

function stopMusic(fade: number) {
  const r = rig;
  if (timer !== null) window.clearInterval(timer);
  timer = null;
  score = null;
  if (!r) return;
  const now = r.ctx.currentTime;
  r.music.gain.cancelScheduledValues(now);
  r.music.gain.setValueAtTime(r.music.gain.value, now);
  r.music.gain.linearRampToValueAtTime(0, now + fade);
  const old = loop;
  loop = null;
  old?.stop(now + fade);
}
