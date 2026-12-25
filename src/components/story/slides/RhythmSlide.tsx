import { getFormatter, getTranslations } from "next-intl/server";
import type { RawGitHubData } from "@/lib/github/types";
import type { WrappedStats } from "@/lib/stats/types";
import { ASSET_MARKUP, ASSET_TAGS, plain } from "../InlineAsset";
import {
  Body,
  Data,
  Headline,
  LiveAnnouncement,
  Reveal,
  Waiting,
} from "../primitives";
import type { StorySlide } from "../Story";
import { WithCommitSample } from "../WithCommitSample";
import { WeekBars } from "./WeekBars";

// Slide 6 (US-09): busiest weekday (S-13) over seven weekday bars, the weekend share
// (S-14), and the peak hour (S-15) in a sentence when the commit sample gives one.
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
  // Contributions per weekday, Monday first; 2 January 2023 is a Monday.
  const perDay = [0, 0, 0, 0, 0, 0, 0];
  for (const { date, count } of stats.rhythm.calendar)
    perDay[(new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7] += count;
  const dayLabels = perDay.map((_, i) =>
    format.dateTime(new Date(Date.UTC(2023, 0, 2 + i)), {
      weekday: "short",
      timeZone: "UTC",
    }),
  );

  return {
    id: "rhythm",
    chapter: "rhythm",
    art: "cells",
    duration: 6500,
    label: `${plain(t.markup("title", { ...ASSET_MARKUP, ...values, data: (c) => c }))}. ${t.markup(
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
              ...ASSET_TAGS,
              ...values,
              data: (chunks) => <Data>{chunks}</Data>,
            })}
          </Headline>
        </Reveal>
        <WeekBars
          days={perDay}
          labels={dayLabels}
          values={perDay.map((count) => format.number(count))}
        />
        <Body delay={1500}>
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
            const peakHour = hourLabel(peak);
            return (
              <>
                <LiveAnnouncement
                  slideId="rhythm"
                  text={t.markup("peak", {
                    hour: peakHour,
                    data: (chunks) => chunks,
                  })}
                />
                <Body delay={2200}>
                  {t.rich("peak", {
                    hour: peakHour,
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
