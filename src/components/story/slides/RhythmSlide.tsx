import { getFormatter, getTranslations } from "next-intl/server";
import type { RawGitHubData } from "@/lib/github/types";
import type { WrappedStats } from "@/lib/stats/types";
import { Body, Data, Headline, Reveal, Waiting } from "../primitives";
import type { StorySlide } from "../Story";
import { WithCommitSample } from "../WithCommitSample";
import { HourChart } from "./HourChart";

// Slide 6 (US-09): busiest weekday (S-13), weekend share (S-14), and the hour profile
// (S-15) when the commit sample gives one; otherwise only the first two.
export async function rhythmSlide(
  stats: WrappedStats,
  data: RawGitHubData,
): Promise<StorySlide | null> {
  const weekday = stats.rhythm.busiestWeekday;
  if (weekday === null) return null;
  const t = await getTranslations("Slides.rhythm");
  const format = await getFormatter();
  // 1 January 2023 is a Sunday: day 0 of getUTCDay.
  const weekdayName = format.dateTime(
    new Date(Date.UTC(2023, 0, 1 + weekday)),
    {
      weekday: "long",
      timeZone: "UTC",
    },
  );
  const hourLabel = (hour: number) =>
    format.dateTime(new Date(Date.UTC(2023, 0, 1, hour)), {
      hour: "numeric",
      timeZone: "UTC",
    });
  const weekend = format.number(stats.rhythm.weekendShare ?? 0, {
    style: "percent",
  });
  const values = { weekday: weekdayName, weekend };

  return {
    id: "rhythm",
    chapter: "rhythm",
    art: "cells",
    duration: 6500,
    label: `${t.markup("title", { ...values, data: (c) => c })}. ${t.markup(
      "weekend",
      {
        ...values,
        data: (c) => c,
      },
    )}`,
    content: (
      <>
        <Reveal>
          <Headline>
            {t.rich("title", {
              ...values,
              data: (chunks) => <Data>{chunks}</Data>,
            })}
          </Headline>
        </Reveal>
        <Body delay={900}>
          {t.rich("weekend", {
            ...values,
            data: (chunks) => <Data>{chunks}</Data>,
          })}
        </Body>
        <WithCommitSample data={data} fallback={<Waiting />}>
          {(sampled) => {
            const hours = sampled.rhythm.hours;
            if (!hours) return null;
            const peak = hours.indexOf(Math.max(...hours));
            return (
              <>
                <HourChart hours={hours} axis={[0, 6, 12, 18].map(hourLabel)} />
                <Body delay={1600}>
                  {t.rich("peak", {
                    hour: hourLabel(peak),
                    data: (chunks) => <Data>{chunks}</Data>,
                  })}
                </Body>
              </>
            );
          }}
        </WithCommitSample>
      </>
    ),
  };
}
