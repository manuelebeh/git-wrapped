import { getFormatter, getTranslations } from "next-intl/server";
import type { RawGitHubData } from "@/lib/github/types";
import type { WrappedStats } from "@/lib/stats/types";
import { Body, CountUp, Data, Headline, Reveal } from "./primitives";
import type { StorySlide } from "./Story";
import { WithCommitSample } from "./WithCommitSample";

// Temporary slides to exercise the story engine on real data. The real slides replace
// them (#31 to #33); delete this file then.
export async function previewSlides(
  stats: WrappedStats,
  data: RawGitHubData,
): Promise<StorySlide[]> {
  const t = await getTranslations("Story.preview");
  const format = await getFormatter();
  const waiting = (
    <p className="type-display-light text-headline animate-pulse text-center">
      {t("waiting")}
    </p>
  );
  const year = stats.year;
  const count = stats.totals.contributions;
  const streak = stats.rhythm.longestStreak?.days ?? 0;
  const language = stats.languages.top[0]?.name;
  const persona = stats.persona?.id;

  const slides: StorySlide[] = [
    {
      id: "intro",
      art: "ripples",
      chapter: "activity",
      duration: 3500,
      label: `${t("intro", { year })} ${stats.name ?? stats.username}`,
      content: (
        <>
          <Reveal>
            <p className="type-display-light text-headline text-center">
              {t("intro", { year })}
            </p>
          </Reveal>
          <Reveal order={1}>
            <p className="type-display text-[12cqw] text-center">
              {stats.name ?? stats.username}
            </p>
          </Reveal>
        </>
      ),
    },
    {
      id: "total",
      art: "rings",
      chapter: "activity",
      duration: 4500,
      label: t("totalLabel", { count, year }),
      content: (
        <>
          <CountUp value={count} />
          <Body delay={1400}>{t("total", { year })}</Body>
        </>
      ),
    },
    {
      id: "streak",
      art: "cells",
      chapter: "rhythm",
      duration: 4500,
      label: t("streakLabel", { count: streak }),
      content: (
        <>
          <CountUp value={streak} />
          <Body delay={1400}>{t("streak")}</Body>
        </>
      ),
    },
    {
      id: "hours",
      art: "cells",
      chapter: "rhythm",
      duration: 4000,
      label: t("hoursLabel"),
      content: (
        <WithCommitSample data={data} fallback={waiting}>
          {(sampled) => {
            const hours = sampled.rhythm.hours;
            if (hours) {
              const peak = hours.indexOf(Math.max(...hours));
              return (
                <Reveal>
                  <Headline>
                    {t.rich("peakHour", {
                      hour: peak,
                      data: (chunks) => <Data>{chunks}</Data>,
                    })}
                  </Headline>
                </Reveal>
              );
            }
            const weekday = sampled.rhythm.busiestWeekday;
            if (weekday === null) return null;
            const name = format.dateTime(
              new Date(Date.UTC(2023, 0, 1 + weekday)),
              {
                weekday: "long",
                timeZone: "UTC",
              },
            );
            return (
              <Reveal>
                <Headline>
                  {t.rich("busiestWeekday", {
                    weekday: name,
                    data: (chunks) => <Data>{chunks}</Data>,
                  })}
                </Headline>
              </Reveal>
            );
          }}
        </WithCommitSample>
      ),
    },
  ];
  if (language) {
    slides.push({
      id: "language",
      art: "blobs",
      chapter: "code",
      duration: 3500,
      label: t("languageLabel", { language }),
      content: (
        <>
          <Reveal>
            <Headline>{t("language")}</Headline>
          </Reveal>
          <Reveal order={1}>
            <p className="type-display text-[14cqw] mt-[4cqw] text-center">
              <Data>{language}</Data>
            </p>
          </Reveal>
        </>
      ),
    });
  }
  if (persona) {
    slides.push({
      id: "persona",
      art: "ripples",
      chapter: "you",
      duration: 4000,
      label: t("persona"),
      content: (
        <WithCommitSample data={data} fallback={waiting}>
          {(sampled) => (
            <>
              <Reveal>
                <Headline>{t("persona")}</Headline>
              </Reveal>
              <Reveal order={1}>
                <p className="type-display text-[11cqw] mt-[4cqw] text-center">
                  {sampled.persona?.id}
                </p>
              </Reveal>
              <Body>{t("soon")}</Body>
            </>
          )}
        </WithCommitSample>
      ),
    });
  }
  return slides;
}
