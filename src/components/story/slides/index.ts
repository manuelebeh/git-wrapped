import type { RawGitHubData } from "@/lib/github/types";
import type { WrappedStats } from "@/lib/stats/types";
import type { StorySlide } from "../Story";
import { breakdownSlide } from "./BreakdownSlide";
import { heatmapSlide } from "./HeatmapSlide";
import { introSlide } from "./IntroSlide";
import { languagesSlide } from "./LanguagesSlide";
import { personaSlide } from "./PersonaSlide";
import { quietSlide } from "./QuietSlide";
import { repositoriesSlide } from "./RepositoriesSlide";
import { rhythmSlide } from "./RhythmSlide";
import { streakSlide } from "./StreakSlide";
import { summarySlide } from "./SummarySlide";
import { totalSlide } from "./TotalSlide";

/**
 * The story, in order (docs/design.md §7). Slides with nothing to show are left out.
 * A year without contributions gets the short empty-year story instead (US-14).
 */
export async function buildSlides(
  stats: WrappedStats,
  data: RawGitHubData,
): Promise<StorySlide[]> {
  if (stats.totals.contributions === 0) {
    return Promise.all([
      introSlide(stats),
      quietSlide(stats),
      summarySlide(stats, data),
    ]);
  }
  const slides = await Promise.all([
    introSlide(stats),
    totalSlide(stats),
    breakdownSlide(stats),
    heatmapSlide(stats),
    streakSlide(stats),
    rhythmSlide(stats, data),
    languagesSlide(stats),
    repositoriesSlide(stats),
    personaSlide(stats, data),
    summarySlide(stats, data),
  ]);
  return slides.flat().filter((slide): slide is StorySlide => slide !== null);
}
