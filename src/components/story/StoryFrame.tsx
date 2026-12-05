import type { ReactNode } from "react";
import type { Chapter } from "@/lib/design/chapters";

// The 9:16 frame every slide is laid out in (docs/design.md §4). Sizes inside use cqw,
// so the content scales with the frame instead of reflowing.
export function StoryFrame({
  chapter = "activity",
  children,
}: {
  chapter?: Chapter;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-1 items-center justify-center bg-ground">
      <div className="story-frame" data-chapter={chapter}>
        {children}
      </div>
    </div>
  );
}
