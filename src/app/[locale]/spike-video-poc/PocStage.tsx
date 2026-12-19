"use client";

import { useEffect, useState } from "react";
import { Story, type StorySlide } from "@/components/story/Story";
import {
  type AudioTimelineSlide,
  renderStoryAudioWav,
} from "@/lib/sound/offline";

declare global {
  interface Window {
    __spikeVideo?: {
      ready: boolean;
      timeline: AudioTimelineSlide[];
      start: () => void;
      renderAudioBase64: () => Promise<{
        base64: string;
        renderMs: number;
        durationSec: number;
      }>;
    };
  }
}

/**
 * Full-viewport 9:16 stage for the video export spike (#101).
 * Preloads fonts and the Three.js SceneCanvas chunk before mounting Story
 * so capture begins cleanly at virtual t = 0 with zero dropped intro frames.
 */
export function PocStage({
  slides,
  timeline,
  login,
  avatarUrl,
  title,
}: {
  slides: StorySlide[];
  timeline: AudioTimelineSlide[];
  login: string;
  avatarUrl: string;
  title: string;
}) {
  const [ready, setReady] = useState(false);
  const [started, setStarted] = useState(false);
  const [staticGrain, setStaticGrain] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const params = new URLSearchParams(window.location.search);
    const manual = params.has("manual");
    setStaticGrain(params.has("staticGrain"));

    Promise.all([
      document.fonts.ready,
      import("@/components/three/SceneCanvas"),
    ]).then(() => {
      if (cancelled) return;
      setReady(true);
      if (!manual) setStarted(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    window.__spikeVideo = {
      ready,
      timeline,
      start() {
        setStarted(true);
      },
      async renderAudioBase64() {
        const { wav, renderMs, durationSec } =
          await renderStoryAudioWav(timeline);
        const bytes = new Uint8Array(wav);
        let binary = "";
        const chunk = 0x8000;
        for (let i = 0; i < bytes.length; i += chunk) {
          binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
        }
        return { base64: btoa(binary), renderMs, durationSec };
      },
    };
    return () => {
      delete window.__spikeVideo;
    };
  }, [ready, timeline]);

  return (
    <div
      data-static-grain={staticGrain ? "true" : undefined}
      className="spike-stage relative h-dvh w-screen overflow-hidden bg-ground text-white [container-type:inline-size]"
    >
      {/* Hide interactive controls (mute/pause/close) in exported video, keeping progress bar + identity */}
      <style>{`
        .spike-stage header button,
        .spike-stage header a {
          display: none !important;
        }
        .spike-stage[data-static-grain="true"] .story-grain {
          animation: none !important;
        }
      `}</style>
      {started ? (
        <Story
          slides={slides}
          login={login}
          avatarUrl={avatarUrl}
          title={title}
        />
      ) : null}
    </div>
  );
}
