import { getTranslations } from "next-intl/server";
import type { WrappedStats } from "@/lib/stats/types";
import { Body, Data, Headline, Reveal } from "../primitives";
import type { StorySlide } from "../Story";

// The empty year (US-14): no contribution in the period, so one kind slide instead of
// empty ones. A year with private contributions shown on the profile is never empty
// (they count in S-01), so the nudge to show them is always useful here.
export async function quietSlide(stats: WrappedStats): Promise<StorySlide> {
  const t = await getTranslations("Slides.quiet");
  const values = {
    year: stats.year,
    progress: stats.inProgress ? "yes" : "no",
  };
  return {
    id: "quiet",
    chapter: "activity",
    art: "ripples",
    duration: 6500,
    label: [
      `${t.markup("headline", { ...values, data: (chunks) => chunks })}.`,
      t("body", values),
      t("private"),
    ].join(" "),
    content: (
      <>
        <Reveal>
          <Headline>
            {t.rich("headline", {
              ...values,
              data: (chunks) => <Data>{chunks}</Data>,
            })}
          </Headline>
        </Reveal>
        <Body>{t("body", values)}</Body>
        <Body delay={1800}>{t("private")}</Body>
      </>
    ),
  };
}
