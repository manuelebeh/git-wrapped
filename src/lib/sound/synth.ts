// The instruments (docs/design.md §8): Web Audio voices built on any BaseAudioContext, so the
// same code plays live and renders offline. No sample, no outside fetch (the CSP allows none).

import type { Pack } from "./packs";
import { type Chord, hz } from "./theory";

/** The mixing desk: buses, sends and the master, built once per context. */
export interface Rig {
  ctx: BaseAudioContext;
  pack: Pack;
  /** Cues. */
  sfx: GainNode;
  /** The score: its level, faded in and out. */
  music: GainNode;
  /** The pad's own bus, pumped by the kick. */
  pad: GainNode;
  /** Muffles the music while the story is paused or held. */
  muffle: BiquadFilterNode;
  /** Sends: a big sky reverb and a dotted-eighth echo. */
  reverb: GainNode;
  echo: GainNode;
  /** Everything, before the limiter. */
  master: GainNode;
  noise: AudioBuffer;
}

/** The level of the score once faded in. */
export const MUSIC_LEVEL = 0.38;
const SFX_LEVEL = 0.9;

export function createRig(
  ctx: BaseAudioContext,
  out: AudioNode,
  pack: Pack,
): Rig {
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -10;
  limiter.knee.value = 6;
  limiter.ratio.value = 6;
  limiter.attack.value = 0.003;
  limiter.release.value = 0.2;
  limiter.connect(out);

  const master = gain(ctx, 0.85);
  master.connect(limiter);

  const sfx = gain(ctx, SFX_LEVEL);
  sfx.connect(master);

  const music = gain(ctx, 0);
  const muffle = ctx.createBiquadFilter();
  muffle.type = "lowpass";
  muffle.frequency.value = 18000;
  muffle.Q.value = 0.7;
  muffle.connect(music);
  music.connect(master);

  const pad = gain(ctx, 1);
  pad.connect(muffle);

  // The sky: a long, dark, stereo tail.
  const convolver = ctx.createConvolver();
  convolver.buffer = impulse(ctx, 3.4);
  const reverb = gain(ctx, pack.space);
  const reverbOut = gain(ctx, 0.7);
  reverb.connect(convolver).connect(reverbOut).connect(master);

  const step = 60 / pack.tempo / 4;
  const delay = ctx.createDelay(2);
  delay.delayTime.value = step * 3;
  const feedback = gain(ctx, 0.32);
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 2600;
  const echo = gain(ctx, 0.5);
  echo.connect(delay).connect(tone).connect(feedback).connect(delay);
  tone.connect(reverb);
  tone.connect(muffle);

  return {
    ctx,
    pack,
    sfx,
    music,
    pad,
    muffle,
    reverb,
    echo,
    master,
    noise: whiteNoise(ctx, 2),
  };
}

export function gain(ctx: BaseAudioContext, value: number): GainNode {
  const node = ctx.createGain();
  node.gain.value = value;
  return node;
}

function impulse(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      const t = i / length;
      // Pre-delay of 20 ms, then an exponential tail darkened by averaging.
      const envelope = i < ctx.sampleRate * 0.02 ? 0 : (1 - t) ** 3.2;
      data[i] = (Math.random() * 2 - 1) * envelope;
    }
    for (let i = 1; i < length; i++)
      data[i] = data[i] * 0.6 + data[i - 1] * 0.4;
  }
  return buffer;
}

function whiteNoise(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Where a voice goes: its bus, and how much of it reaches the reverb and the echo. */
export interface Route {
  bus: AudioNode;
  reverb?: number;
  echo?: number;
}

function route(rig: Rig, node: AudioNode, to: Route) {
  node.connect(to.bus);
  if (to.reverb) node.connect(gain(rig.ctx, to.reverb)).connect(rig.reverb);
  if (to.echo) node.connect(gain(rig.ctx, to.echo)).connect(rig.echo);
}

/** An envelope that rises in `attack` and falls exponentially over `decay` seconds. */
function strike(
  param: AudioParam,
  at: number,
  peak: number,
  attack: number,
  decay: number,
) {
  param.setValueAtTime(0.0001, at);
  param.exponentialRampToValueAtTime(peak, at + attack);
  param.exponentialRampToValueAtTime(0.0001, at + attack + decay);
}

function osc(
  rig: Rig,
  type: OscillatorType,
  frequency: number,
  at: number,
  stop: number,
  detune = 0,
): OscillatorNode {
  const node = rig.ctx.createOscillator();
  node.type = type;
  node.frequency.value = frequency;
  node.detune.value = detune;
  node.start(at);
  node.stop(stop);
  return node;
}

/** A glassy bell: three inharmonic partials, the high ones dying first. */
export function bell(
  rig: Rig,
  midi: number,
  at: number,
  level: number,
  decay: number,
  to: Route,
) {
  const out = gain(rig.ctx, 1);
  route(rig, out, to);
  const partials = [
    [1, 1, rig.pack.bell],
    [2.76, 0.28, "sine"],
    [5.4, 0.1, "sine"],
  ] as const;
  // Square bells are loud: keep their level in line with the sine ones.
  const scale = rig.pack.bell === "square" ? 0.6 : 1;
  for (const [ratio, amount, type] of partials) {
    const env = gain(rig.ctx, 0);
    const length = decay / ratio ** 0.5;
    strike(env.gain, at, level * amount * scale, 0.004, length);
    osc(rig, type, hz(midi) * ratio, at, at + length + 0.05)
      .connect(env)
      .connect(out);
  }
}

/** A plucked note: bright attack, filter closing as it fades. */
export function pluck(
  rig: Rig,
  midi: number,
  at: number,
  level: number,
  to: Route,
) {
  const decay = rig.pack.pluckDecay;
  const filter = rig.ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 2;
  filter.frequency.setValueAtTime(6500, at);
  filter.frequency.exponentialRampToValueAtTime(1100, at + decay);
  const env = gain(rig.ctx, 0);
  strike(env.gain, at, level, 0.004, decay);
  osc(rig, rig.pack.arp, hz(midi), at, at + decay + 0.05)
    .connect(filter)
    .connect(env);
  route(rig, env, to);
}

/** A held chord: two detuned voices per note under a low-pass, slow in and out. */
export function pad(
  rig: Rig,
  chord: Chord,
  at: number,
  length: number,
  cutoff: number,
  level: number,
) {
  const filter = rig.ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 0.8;
  filter.frequency.setValueAtTime(cutoff * 0.6, at);
  filter.frequency.linearRampToValueAtTime(cutoff, at + length * 0.6);
  const env = gain(rig.ctx, 0);
  const attack = Math.min(0.8, length / 3);
  const release = 1.4;
  env.gain.setValueAtTime(0, at);
  env.gain.linearRampToValueAtTime(level, at + attack);
  env.gain.setValueAtTime(level, at + length);
  env.gain.linearRampToValueAtTime(0, at + length + release);
  filter.connect(env);
  route(rig, env, { bus: rig.pad, reverb: 0.6 });
  const stop = at + length + release + 0.05;
  const voice = rig.pack.pad === "square" ? 0.4 : 1;
  for (const note of chord.tones) {
    for (const detune of [-8, 8]) {
      const v = gain(rig.ctx, 0.11 * voice);
      osc(rig, rig.pack.pad, hz(note), at, stop, detune).connect(v);
      v.connect(filter);
    }
  }
}

/** The bass: the root with its octave, short and round. */
export function bassNote(
  rig: Rig,
  midi: number,
  at: number,
  length: number,
  level: number,
) {
  const env = gain(rig.ctx, 0);
  env.gain.setValueAtTime(0.0001, at);
  env.gain.exponentialRampToValueAtTime(level, at + 0.012);
  env.gain.exponentialRampToValueAtTime(level * 0.5, at + 0.25);
  env.gain.setValueAtTime(level * 0.5, at + length);
  env.gain.exponentialRampToValueAtTime(0.0001, at + length + 0.15);
  const stop = at + length + 0.2;
  osc(rig, rig.pack.bass, hz(midi), at, stop).connect(env);
  // The octave lets small speakers hear a bass they cannot play.
  const upper = gain(rig.ctx, 0.25);
  osc(rig, "triangle", hz(midi + 12), at, stop)
    .connect(upper)
    .connect(env);
  route(rig, env, { bus: rig.muffle });
}

/** A soft kick, which also pumps the pad. */
export function kick(rig: Rig, at: number, level: number, to: AudioNode) {
  const env = gain(rig.ctx, 0);
  strike(env.gain, at, level, 0.002, 0.32);
  const body = osc(rig, "sine", 150, at, at + 0.4);
  body.frequency.setValueAtTime(150, at);
  body.frequency.exponentialRampToValueAtTime(46, at + 0.12);
  body.connect(env).connect(to);
  const pump = rig.pad.gain;
  pump.setValueAtTime(0.5, at);
  pump.linearRampToValueAtTime(1, at + 0.28);
}

/** A burst of noise through a filter: hats, snares, crashes. */
export function noise(
  rig: Rig,
  at: number,
  length: number,
  level: number,
  filter: { type: BiquadFilterType; frequency: number; q?: number },
  to: Route,
) {
  const source = rig.ctx.createBufferSource();
  source.buffer = rig.noise;
  source.loop = true;
  const shape = rig.ctx.createBiquadFilter();
  shape.type = filter.type;
  shape.frequency.value = filter.frequency;
  shape.Q.value = filter.q ?? 0.7;
  const env = gain(rig.ctx, 0);
  strike(env.gain, at, level, 0.002, length);
  source.connect(shape).connect(env);
  route(rig, env, to);
  source.start(at, Math.random());
  source.stop(at + length + 0.05);
}

/** Noise swept through a band-pass, rising or falling: whooshes and risers. */
export function sweep(
  rig: Rig,
  at: number,
  length: number,
  from: number,
  to: number,
  level: number,
  route_: Route,
  q = 1.2,
) {
  const source = rig.ctx.createBufferSource();
  source.buffer = rig.noise;
  source.loop = true;
  const band = rig.ctx.createBiquadFilter();
  band.type = "bandpass";
  band.Q.value = q;
  band.frequency.setValueAtTime(from, at);
  band.frequency.exponentialRampToValueAtTime(to, at + length);
  const env = gain(rig.ctx, 0);
  const rising = to > from;
  env.gain.setValueAtTime(0.0001, at);
  if (rising) {
    env.gain.exponentialRampToValueAtTime(level, at + length);
    env.gain.linearRampToValueAtTime(0, at + length + 0.03);
  } else {
    env.gain.exponentialRampToValueAtTime(level, at + length * 0.2);
    env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  }
  source.connect(band).connect(env);
  route(rig, env, route_);
  source.start(at, Math.random());
  source.stop(at + length + 0.1);
}

/** A tone gliding between two pitches. */
export function glide(
  rig: Rig,
  type: OscillatorType,
  from: number,
  to: number,
  at: number,
  length: number,
  level: number,
  route_: Route,
  fade: "in" | "out",
) {
  const node = osc(rig, type, from, at, at + length + 0.05);
  node.frequency.setValueAtTime(from, at);
  node.frequency.exponentialRampToValueAtTime(to, at + length);
  const env = gain(rig.ctx, 0);
  env.gain.setValueAtTime(0.0001, at);
  if (fade === "in") {
    env.gain.exponentialRampToValueAtTime(level, at + length);
    env.gain.linearRampToValueAtTime(0, at + length + 0.03);
  } else {
    env.gain.exponentialRampToValueAtTime(level, at + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  }
  node.connect(env);
  route(rig, env, route_);
}
