"use client";

import { useCallback, useState } from "react";
import type { StorySlide } from "@/components/story/Story";
import { Story } from "@/components/story/Story";
import { StoryFrame } from "@/components/story/StoryFrame";
import type { WrappedStats } from "@/lib/stats/types";
import { Replay } from "./Replay";

// The reel first. When it finishes, the page becomes the recap.
export function WrappedShow({
  slides,
  stats,
  login,
  avatarUrl,
  title,
}: {
  slides: StorySlide[];
  stats: WrappedStats;
  login: string;
  avatarUrl: string;
  title: string;
}) {
  const [reel, setReel] = useState(true);
  const finish = useCallback(() => setReel(false), []);
  const replay = useCallback(() => setReel(true), []);

  if (!reel) return <Replay stats={stats} onReplay={replay} />;
  return (
    <StoryFrame>
      <Story
        slides={slides}
        login={login}
        avatarUrl={avatarUrl}
        title={title}
        onFinished={finish}
      />
    </StoryFrame>
  );
}
