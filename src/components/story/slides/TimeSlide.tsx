import { getFormatter, getTranslations } from "next-intl/server";
import type { WrappedStats } from "@/lib/stats/types";
import { Body, CountUp } from "../primitives";
import type { StorySlide } from "../Story";

// Estimated hours, then the joke that matches the volume.
export async function timeSlide(
  stats: WrappedStats,
): Promise<StorySlide | null> {
  if (stats.totals.contributions === 0) return null;
  const t = await getTranslations("Slides.time");
  const format = await getFormatter();
  const hours = stats.portrait.estimatedHours;
  const tone = stats.portrait.timeTone;
  return {
    id: "time",
    chapter: "rhythm",
    art: "ripples",
    duration: 6200,
    label: `${format.number(hours)} ${t("body", { count: hours })}. ${t(tone)}`,
    content: (
      <>
        <CountUp value={hours} />
        <Body delay={1400}>{t("body", { count: hours })}</Body>
        <Body delay={2200}>{t("note")}</Body>
        <Body delay={3100}>{t(tone)}</Body>
      </>
    ),
  };
}
