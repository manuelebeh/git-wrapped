import {
  type AbstractIntlMessages,
  createFormatter,
  createTranslator,
} from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { cardContent, cardPreviews } from "@/components/card/card-content";
import { PERSONA_KEYS } from "@/components/persona/personas";
import type { RawGitHubData } from "@/lib/github/types";
import type { WrappedStats } from "@/lib/stats/types";
import { Waiting } from "../primitives";
import { SharePanel } from "../SharePanel";
import type { StorySlide } from "../Story";
import { WithCommitSample } from "../WithCommitSample";

// Slide 10 (US-13), last of both stories: the share cards and the share buttons. They show
// the persona chosen with the commit sample, so its key and description wait for it.
export async function summarySlide(
  stats: WrappedStats,
  data: RawGitHubData,
): Promise<StorySlide> {
  const t = await getTranslations("Slides.summary");
  const story = await getTranslations("Story");
  const locale = await getLocale();
  const card = createTranslator({
    locale,
    messages: (await getMessages()) as AbstractIntlMessages,
  });
  const format = createFormatter({ locale });
  const progress = stats.inProgress ? "yes" : "no";
  const empty = stats.totals.contributions === 0;

  const panel = (sampled: WrappedStats) => (
    <SharePanel
      colour={sampled.persona ? PERSONA_KEYS[sampled.persona.id] : "green"}
      login={sampled.username}
      year={sampled.year}
      cards={cardPreviews(cardContent(sampled, card, format))}
      title={story("title", {
        username: sampled.username,
        year: sampled.year,
      })}
    />
  );

  return {
    id: "summary",
    // The empty year stays in the Activity chapter (docs/design.md §7).
    chapter: empty ? "activity" : "you",
    duration: 6000,
    label: t("label", { year: stats.year, progress }),
    content: empty ? (
      panel(stats)
    ) : (
      <WithCommitSample data={data} fallback={<Waiting />}>
        {panel}
      </WithCommitSample>
    ),
  };
}
