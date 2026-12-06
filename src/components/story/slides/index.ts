import type { RawGitHubData } from "@/lib/github/types";
import type { WrappedStats } from "@/lib/stats/types";
import { previewSlides } from "../preview-slides";
import type { StorySlide } from "../Story";
import { breakdownSlide } from "./BreakdownSlide";
import { heatmapSlide } from "./HeatmapSlide";
import { introSlide } from "./IntroSlide";
import { languagesSlide } from "./LanguagesSlide";
import { repositoriesSlide } from "./RepositoriesSlide";
import { rhythmSlide } from "./RhythmSlide";
import { streakSlide } from "./StreakSlide";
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
    streakSlide(stats),
    rhythmSlide(stats, data),
    languagesSlide(stats),
    repositoriesSlide(stats),
    // Until the persona slide exists (#33).
    previewSlides(stats, data),
  ]);
  return slides.flat().filter((slide): slide is StorySlide => slide !== null);
}
