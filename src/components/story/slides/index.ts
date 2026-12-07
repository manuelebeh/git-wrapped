import type { RawGitHubData } from "@/lib/github/types";
import type { WrappedStats } from "@/lib/stats/types";
import type { StorySlide } from "../Story";
import { breakdownSlide } from "./BreakdownSlide";
import { commitsSlide } from "./CommitsSlide";
import { heatmapSlide } from "./HeatmapSlide";
import { introSlide } from "./IntroSlide";
import { kindsSlide } from "./KindsSlide";
import { languagesSlide } from "./LanguagesSlide";
import { obsessionSlide } from "./ObsessionSlide";
import { originSlide } from "./OriginSlide";
import { personaSlide } from "./PersonaSlide";
import { pullsSlide } from "./PullsSlide";
import { quietSlide } from "./QuietSlide";
import { repositoriesSlide } from "./RepositoriesSlide";
import { rhythmSlide } from "./RhythmSlide";
import { streakSlide } from "./StreakSlide";
import { summarySlide } from "./SummarySlide";
import { timeSlide } from "./TimeSlide";
import { totalSlide } from "./TotalSlide";
import { trophiesSlide } from "./TrophiesSlide";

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
    commitsSlide(stats),
    pullsSlide(stats),
    heatmapSlide(stats),
    streakSlide(stats),
    rhythmSlide(stats, data),
    timeSlide(stats),
    languagesSlide(stats),
    repositoriesSlide(stats),
    obsessionSlide(stats),
    kindsSlide(stats),
    originSlide(stats),
    trophiesSlide(stats),
    personaSlide(stats, data),
    summarySlide(stats, data),
  ]);
  return slides.flat().filter((slide): slide is StorySlide => slide !== null);
}
