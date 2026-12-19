"use client";

import type { Chapter } from "@/lib/design/chapters";
import { playCue } from "./cues";
import { DEFAULT_PACK, PACKS, type PackId } from "./packs";
import { Score } from "./score";
import { createRig, MUSIC_LEVEL } from "./synth";
import { PROGRESSIONS, slideIntensity, slideSection } from "./theory";

export interface AudioTimelineSlide {
  id: string;
  chapter: Chapter;
  duration: number;
}

/**
 * Renders the story's procedural Web Audio score and chapter cues offline into a stereo
 * 16-bit PCM WAV buffer using OfflineAudioContext, driven by the exact slide timeline.
 */
export async function renderStoryAudioWav(
  slides: AudioTimelineSlide[],
  packId: PackId = DEFAULT_PACK,
  sampleRate = 48_000,
): Promise<{ wav: ArrayBuffer; renderMs: number; durationSec: number }> {
  const started = performance.now();
  const totalMs = slides.reduce((sum, s) => sum + s.duration, 0);
  const durationSec = Math.max(0.5, totalMs / 1000);
  const length = Math.ceil(durationSec * sampleRate);

  const ctx = new OfflineAudioContext(2, length, sampleRate);
  const pack = PACKS[packId];
  const rig = createRig(ctx, ctx.destination, pack);

  rig.master.gain.setValueAtTime(0.85, 0);
  rig.music.gain.setValueAtTime(0, 0);
  const fadeIn = Math.min(1.8, durationSec * 0.25);
  const fadeOut = Math.min(1.5, durationSec * 0.2);
  rig.music.gain.linearRampToValueAtTime(MUSIC_LEVEL, fadeIn);
  if (durationSec > fadeIn + fadeOut) {
    rig.music.gain.setValueAtTime(MUSIC_LEVEL, durationSec - fadeOut);
  }
  rig.music.gain.linearRampToValueAtTime(0, durationSec);

  const score = pack.music ? new Score(rig, 0.05) : null;
  let cursor = 0;

  for (let i = 0; i < slides.length; i++) {
    const slide = slides[i];
    const section = slideSection(slide.id, slide.chapter);
    const intensity = slideIntensity(slide.id, slide.chapter);
    const opensChapter = i > 0 && slides[i - 1].chapter !== slide.chapter;

    if (score) {
      score.setSection(section);
      score.setIntensity(intensity);
    }
    if (opensChapter) {
      playCue(rig, "chapter", cursor + 0.01, {
        chord: PROGRESSIONS[section][0],
      });
    }

    const end = cursor + slide.duration / 1000;
    score?.schedule(end);
    cursor = end;
  }

  const buffer = await ctx.startRendering();
  const wav = encodeWav16(buffer);
  return {
    wav,
    renderMs: Math.round(performance.now() - started),
    durationSec,
  };
}

/** Encodes a stereo/mono AudioBuffer into a standard RIFF WAVE 16-bit PCM ArrayBuffer. */
function encodeWav16(audio: AudioBuffer): ArrayBuffer {
  const channels = audio.numberOfChannels;
  const frames = audio.length;
  const bytesPerSample = 2;
  const dataBytes = frames * channels * bytesPerSample;
  const out = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(out);

  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(view, 8, "WAVE");
  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, channels, true);
  view.setUint32(24, audio.sampleRate, true);
  view.setUint32(28, audio.sampleRate * channels * bytesPerSample, true);
  view.setUint16(32, channels * bytesPerSample, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, "data");
  view.setUint32(40, dataBytes, true);

  const channelData = Array.from({ length: channels }, (_, c) =>
    audio.getChannelData(c),
  );
  let offset = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const sample = Math.max(-1, Math.min(1, channelData[c][i]));
      view.setInt16(
        offset,
        sample < 0 ? sample * 0x8000 : sample * 0x7fff,
        true,
      );
      offset += 2;
    }
  }
  return out;
}

function writeAscii(view: DataView, offset: number, text: string) {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}
