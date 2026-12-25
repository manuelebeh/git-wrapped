import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import type { WrappedStats } from "@/lib/stats/types";
import { Body, Data, Headline, Reveal } from "../primitives";
import type { StorySlide } from "../Story";

const GITHUB_PROFILE_SETTINGS = "https://github.com/settings/profile";

// The empty year (US-14): no contribution in the period, so one kind slide instead of
// empty ones. A year with private contributions shown on the profile is never empty
// (they count in S-01), so the nudge to show them is always useful here.
export async function quietSlide(stats: WrappedStats): Promise<StorySlide> {
  const [t, home] = await Promise.all([
    getTranslations("Slides.quiet"),
    getTranslations("Home"),
  ]);
  const values = {
    year: stats.year,
    progress: stats.inProgress ? "yes" : "no",
  };
  const link = (chunks: ReactNode) => (
    <a
      href={GITHUB_PROFILE_SETTINGS}
      className="text-white underline decoration-key/60 underline-offset-4 transition-colors hover:decoration-key"
      target="_blank"
      rel="noreferrer"
    >
      {chunks}
      <span className="sr-only"> {home("newTab")}</span>
    </a>
  );
  return {
    id: "quiet",
    chapter: "activity",
    art: "ripples",
    duration: 6500,
    label: [
      `${t.markup("headline", { ...values, data: (chunks) => chunks })}.`,
      t("body", values),
      t.markup("private", { link: (chunks) => chunks }),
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
        <Body delay={1800}>{t.rich("private", { link })}</Body>
      </>
    ),
  };
}
