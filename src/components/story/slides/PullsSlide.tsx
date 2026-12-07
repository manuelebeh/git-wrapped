import { getTranslations } from "next-intl/server";
import type { WrappedStats } from "@/lib/stats/types";
import { Body, CountUp } from "../primitives";
import type { StorySlide } from "../Story";

// Every pull request opened in the year.
export async function pullsSlide(
  stats: WrappedStats,
): Promise<StorySlide | null> {
  const count = stats.totals.pullRequests;
  if (count === 0) return null;
  const t = await getTranslations("Slides.pulls");
  return {
    id: "pulls",
    chapter: "activity",
    art: "rings",
    duration: 4800,
    label: `${t("body", { count })}. ${t("line")}`,
    content: (
      <>
        <CountUp value={count} />
        <Body delay={1400}>{t("body", { count })}</Body>
        <Body delay={2300}>{t("line")}</Body>
      </>
    ),
  };
}
