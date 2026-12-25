"use client";

import { useCallback, useEffect, useState } from "react";
import { CardHueProvider } from "@/components/card/CardHue";
import type { StorySlide } from "@/components/story/Story";
import { Story } from "@/components/story/Story";
import { StoryFrame } from "@/components/story/StoryFrame";
import type { WrappedStats } from "@/lib/stats/types";
import { Replay } from "./Replay";

// The reel first. When it finishes, the page becomes the recap.
export function WrappedShow({
  slides,
  stats,
  persona,
  login,
  avatarUrl,
  title,
}: {
  slides: StorySlide[];
  stats: WrappedStats;
  /** The persona with the commit sample (S-15), as the share card names it. */
  persona: Promise<WrappedStats["persona"]>;
  login: string;
  avatarUrl: string;
  title: string;
}) {
  const [reel, setReel] = useState(true);
  const finish = useCallback(() => setReel(false), []);
  const replay = useCallback(() => setReel(true), []);
  // It arrives after the story has started: the recap takes it when it is there.
  const [named, setNamed] = useState(stats.persona);
  useEffect(() => {
    let cancelled = false;
    Promise.resolve(persona).then(
      (resolved) => {
        if (!cancelled) setNamed(resolved);
      },
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [persona]);

  return (
    <CardHueProvider>
      {reel ? (
        <StoryFrame>
          <Story
            slides={slides}
            login={login}
            avatarUrl={avatarUrl}
            title={title}
            onFinished={finish}
          />
        </StoryFrame>
      ) : (
        <Replay stats={{ ...stats, persona: named }} onReplay={replay} />
      )}
    </CardHueProvider>
  );
}
