import { getFormatter, getTranslations } from "next-intl/server";
import type { WrappedStats } from "@/lib/stats/types";
import { Body, CountUp, Data } from "../primitives";
import type { StorySlide } from "../Story";

// Slide 2 (US-05): total contributions (S-01), then the change vs last year (S-08).
export async function totalSlide(stats: WrappedStats): Promise<StorySlide> {
  const t = await getTranslations("Slides.total");
  const format = await getFormatter();
  const count = stats.totals.contributions;
  const progress = stats.inProgress ? "yes" : "no";
  const delta = stats.previousYearDelta;
  const deltaKey =
    delta === null ? null : delta > 0 ? "up" : delta < 0 ? "down" : "same";
  const deltaValues = {
    pct: format.number(Math.abs(delta ?? 0) / 100, { style: "percent" }),
    previous: stats.year - 1,
    progress,
  };
  const body = t("body", { count, year: stats.year, progress });
  return {
    id: "total",
    chapter: "activity",
    art: "rings",
    duration: deltaKey ? 5500 : 4500,
    label: [
      `${format.number(count)} ${body}.`,
      deltaKey ? t.markup(deltaKey, { ...deltaValues, data: (c) => c }) : "",
    ].join(" "),
    content: (
      <>
        <CountUp value={count} />
        <Body delay={1400}>{body}</Body>
        {deltaKey ? (
          <Body delay={2400}>
            {t.rich(deltaKey, {
              ...deltaValues,
              data: (chunks) => <Data>{chunks}</Data>,
            })}
          </Body>
        ) : null}
      </>
    ),
  };
}
