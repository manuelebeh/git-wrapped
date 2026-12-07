import { getFormatter, getTranslations } from "next-intl/server";
import type { WrappedStats } from "@/lib/stats/types";
import { ASSET_MARKUP, ASSET_TAGS, plain } from "../InlineAsset";
import { Body, Data, Headline, Reveal } from "../primitives";
import type { StorySlide } from "../Story";
import { HeatmapChart } from "./HeatmapChart";
import { heatmapMonths } from "./heatmap";

// Slide 4 (US-07): the year as a contribution grid, and the busiest month (S-12).
// null without contribution: the empty-year story has no heatmap (US-14).
export async function heatmapSlide(
  stats: WrappedStats,
): Promise<StorySlide | null> {
  const busiest = stats.rhythm.busiestMonth;
  if (busiest === null) return null;
  const t = await getTranslations("Slides.heatmap");
  const format = await getFormatter();
  const months = heatmapMonths(stats.rhythm.calendar);
  const monthName = (month: number, style: "long" | "short") =>
    format.dateTime(new Date(Date.UTC(stats.year, month, 1)), {
      month: style,
      timeZone: "UTC",
    });
  const count = months.find((m) => m.month === busiest)?.total ?? 0;
  const month = monthName(busiest, "long");

  return {
    id: "heatmap",
    chapter: "activity",
    // No background art: a blurred grid behind the chart would compete with it.
    duration: 6500,
    label: `${plain(t.markup("title", { ...ASSET_MARKUP, month, data: (c) => c }))}. ${t("body", { count })}.`,
    content: (
      <>
        <Reveal>
          <Headline>
            {t.rich("title", {
              ...ASSET_TAGS,
              month,
              data: (chunks) => <Data>{chunks}</Data>,
            })}
          </Headline>
        </Reveal>
        <Reveal order={1} className="w-full">
          <HeatmapChart
            months={months}
            labels={months.map((m) => monthName(m.month, "short"))}
            busiest={busiest}
          />
        </Reveal>
        <Body delay={2000}>{t("body", { count })}</Body>
      </>
    ),
  };
}
