import type { ReactNode } from "react";
import type { Chapter } from "@/lib/design/chapters";

/** Where the story puts its ambient light on a desktop screen (StoryAmbient.tsx). */
export const AMBIENT_ID = "story-ambient";

// The 9:16 frame every slide is laid out in (docs/design.md §4). Sizes inside use cqw,
// so the content scales with the frame instead of reflowing. On a desktop screen the ground
// around it holds the ambient light of the chapter.
export function StoryFrame({
  chapter = "activity",
  children,
}: {
  chapter?: Chapter;
  children: ReactNode;
}) {
  return (
    <main className="relative isolate flex min-h-dvh flex-1 items-center justify-center overflow-hidden bg-ground">
      <div id={AMBIENT_ID} className="absolute inset-0 -z-10" />
      <div className="story-frame" data-chapter={chapter}>
        {children}
      </div>
    </main>
  );
}
