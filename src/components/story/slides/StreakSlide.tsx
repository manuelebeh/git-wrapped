import { getFormatter, getTranslations } from "next-intl/server";
import type { WrappedStats } from "@/lib/stats/types";
import { Body, CountUp, Data } from "../primitives";
import type { StorySlide } from "../Story";

// Slide 5 (US-08): the longest streak with its dates (S-10), and the days off (S-11).
export async function streakSlide(
  stats: WrappedStats,
): Promise<StorySlide | null> {
  const streak = stats.rhythm.longestStreak;
  if (!streak) return null;
  const t = await getTranslations("Slides.streak");
  const format = await getFormatter();
  const day = (date: string) => new Date(`${date}T00:00:00Z`);
  const style = { day: "numeric", month: "long", timeZone: "UTC" } as const;
  const dates =
    streak.start === streak.end
      ? t("oneDay", { date: format.dateTime(day(streak.start), style) })
      : t("range", {
          start: format.dateTime(day(streak.start), style),
          end: format.dateTime(day(streak.end), style),
        });
  const daysOff = stats.rhythm.daysOff;
  const body = t("body", { count: streak.days });

  return {
    id: "streak",
    chapter: "rhythm",
    art: "cells",
    duration: 6000,
    label: `${format.number(streak.days)} ${body}. ${dates}. ${t.markup(
      "daysOff",
      {
        count: daysOff,
        data: (c) => c,
      },
    )}`,
    content: (
      <>
        <CountUp value={streak.days} />
        <Body delay={1400}>{body}</Body>
        <Body delay={1900}>{dates}</Body>
        <Body delay={2800}>
          {t.rich("daysOff", {
            count: daysOff,
            data: (chunks) => <Data>{chunks}</Data>,
          })}
        </Body>
      </>
    ),
  };
}
