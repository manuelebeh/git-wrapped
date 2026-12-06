import type { RawGitHubData } from "@/lib/github/types";
import type { WrappedStats } from "@/lib/stats/types";
import { previewSlides } from "../preview-slides";
import type { StorySlide } from "../Story";
import { breakdownSlide } from "./BreakdownSlide";
import { heatmapSlide } from "./HeatmapSlide";
import { introSlide } from "./IntroSlide";
import { totalSlide } from "./TotalSlide";

/** The story, in order (docs/design.md §7). Slides with nothing to show are left out. */
export async function buildSlides(
  stats: WrappedStats,
  data: RawGitHubData,
): Promise<StorySlide[]> {
  const slides = await Promise.all([
    introSlide(stats),
    totalSlide(stats),
    breakdownSlide(stats),
    heatmapSlide(stats),
    // Until the rhythm, code and persona slides exist (#32, #33).
    previewSlides(stats, data),
  ]);
  return slides.flat().filter((slide): slide is StorySlide => slide !== null);
}
