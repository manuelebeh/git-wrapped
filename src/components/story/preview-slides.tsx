import { getTranslations } from "next-intl/server";
import type { RawGitHubData } from "@/lib/github/types";
import type { WrappedStats } from "@/lib/stats/types";
import { Body, Headline, Reveal, Waiting } from "./primitives";
import type { StorySlide } from "./Story";
import { WithCommitSample } from "./WithCommitSample";

// Temporary persona slide until the real one exists (#33); delete this file then.
export async function previewSlides(
  stats: WrappedStats,
  data: RawGitHubData,
): Promise<StorySlide[]> {
  if (!stats.persona) return [];
  const t = await getTranslations("Story.preview");
  return [
    {
      id: "persona",
      art: "ripples",
      chapter: "you",
      duration: 4000,
      label: t("persona"),
      content: (
        <WithCommitSample data={data} fallback={<Waiting />}>
          {(sampled) => (
            <>
              <Reveal>
                <Headline>{t("persona")}</Headline>
              </Reveal>
              <Reveal order={1}>
                <p className="type-display mt-[4cqw] text-[11cqw] text-center">
                  {sampled.persona?.id}
                </p>
              </Reveal>
              <Body>{t("soon")}</Body>
            </>
          )}
        </WithCommitSample>
      ),
    },
  ];
}
