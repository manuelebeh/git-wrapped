import { getFormatter, getTranslations } from "next-intl/server";
import type { WrappedStats } from "@/lib/stats/types";
import { Body, CountUp } from "../primitives";
import { StatList, type StatRowData } from "../StatList";
import type { StorySlide } from "../Story";

// The estimated hours, then the longest streak with its dates (S-10) and the days off
// (S-11) in a divided list, then the joke that matches the volume.
export async function timeSlide(
  stats: WrappedStats,
): Promise<StorySlide | null> {
  if (stats.totals.contributions === 0) return null;
  const t = await getTranslations("Slides.time");
  const tStreak = await getTranslations("Slides.streak");
  const labels = await getTranslations("Replay");
  const format = await getFormatter();
  const hours = stats.portrait.estimatedHours;
  const tone = stats.portrait.timeTone;
  const streak = stats.rhythm.longestStreak;
  const day = (date: string) => new Date(`${date}T00:00:00Z`);
  const style = { day: "numeric", month: "long", timeZone: "UTC" } as const;
  const rows: StatRowData[] = [];
  if (streak)
    rows.push({
      id: "streak",
      icon: "flame",
      tone: "ember",
      label: labels("streakLabel"),
      value: format.number(streak.days),
      detail:
        streak.start === streak.end
          ? tStreak("oneDay", {
              date: format.dateTime(day(streak.start), style),
            })
          : tStreak("range", {
              start: format.dateTime(day(streak.start), style),
              end: format.dateTime(day(streak.end), style),
            }),
    });
  rows.push({
    id: "off",
    icon: "calendar",
    tone: "blue",
    label: t("daysOffLabel"),
    value: format.number(stats.rhythm.daysOff),
  });

  return {
    id: "time",
    chapter: "rhythm",
    art: "ripples",
    duration: 7000,
    label: [
      `${format.number(hours)} ${t("body", { count: hours })}`,
      ...rows.map(
        (row) =>
          `${row.label}: ${row.value}${row.detail ? ` (${row.detail})` : ""}`,
      ),
      t(tone),
    ].join(". "),
    content: (
      <>
        <CountUp value={hours} />
        <Body delay={1200}>{t("body", { count: hours })}</Body>
        <StatList rows={rows} first={3} className="mt-[6cqw]" />
        <Body delay={2900}>{t(tone)}</Body>
      </>
    ),
  };
}
