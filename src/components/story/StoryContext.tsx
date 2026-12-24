"use client";

import { createContext, useContext } from "react";

export interface StoryPlayback {
  /** The current slide's timer runs (not paused, held, hidden or finished). */
  playing: boolean;
  /** prefers-reduced-motion: no movement, no count, no auto-advance. */
  reduced: boolean;
  /** Pauses the story, for a slide the visitor is working with. */
  pause?: () => void;
}

export const StoryContext = createContext<StoryPlayback>({
  playing: true,
  reduced: false,
});

export function useStoryPlayback(): StoryPlayback {
  return useContext(StoryContext);
}
