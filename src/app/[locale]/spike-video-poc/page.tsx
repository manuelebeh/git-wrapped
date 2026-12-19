import { getTranslations } from "next-intl/server";
import { sampleStats } from "@/components/landing/sample-stats";
import type { StorySlide } from "@/components/story/Story";
import { languagesSlide } from "@/components/story/slides/LanguagesSlide";
import { totalSlide } from "@/components/story/slides/TotalSlide";
import { PocStage } from "./PocStage";

// Minimal 1x1 solid PNG data URI (safe with next/image without external fetches or SVG flags).
const SAMPLE_AVATAR =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";

/**
 * Spike #101 proof-of-concept route: mounts two real slides across a chapter boundary
 * (activity -> code) to exercise CountUp, Universe3D (discs -> cluster), CopilotSky
 * cross-fade (planet/blue -> aurora/ember), Motion push transition, StatList, Grain,
 * and OfflineAudioContext soundtrack + chapter cue rendering.
 */
export default async function SpikeVideoPocPage() {
  const stats = sampleStats(2025);
  const story = await getTranslations("Story");
  const slides = (
    await Promise.all([totalSlide(stats), languagesSlide(stats)])
  ).filter((slide): slide is StorySlide => slide !== null);

  const timeline = slides.map((s) => ({
    id: s.id,
    chapter: s.chapter,
    duration: s.duration,
  }));

  return (
    <PocStage
      slides={slides}
      timeline={timeline}
      login={stats.username}
      avatarUrl={SAMPLE_AVATAR}
      title={story("title", { username: stats.username, year: stats.year })}
    />
  );
}
