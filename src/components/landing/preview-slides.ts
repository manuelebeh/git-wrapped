import type { StorySlide } from "@/components/story/Story";
import { breakdownSlide } from "@/components/story/slides/BreakdownSlide";
import { heatmapSlide } from "@/components/story/slides/HeatmapSlide";
import { languagesSlide } from "@/components/story/slides/LanguagesSlide";
import { timeSlide } from "@/components/story/slides/TimeSlide";
import { totalSlide } from "@/components/story/slides/TotalSlide";
import { sampleStats } from "./sample-stats";

/** The slides of the landing's preview: one or two per chapter, on the fictional year. */
export async function previewSlides(
  year: number,
): Promise<Omit<StorySlide, "label">[]> {
  const stats = sampleStats(year);
  const slides = await Promise.all([
    totalSlide(stats),
    heatmapSlide(stats),
    timeSlide(stats),
    breakdownSlide(stats),
    languagesSlide(stats),
  ]);
  return slides
    .filter((slide): slide is StorySlide => slide !== null)
    .map(({ label: _label, ...slide }) => slide);
}
