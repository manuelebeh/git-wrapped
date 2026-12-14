import {
  type AbstractIntlMessages,
  createFormatter,
  createTranslator,
} from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import { cardContent } from "@/components/card/card-content";
import { CARD_VERSION } from "@/components/card/card-version";
import { PERSONA_KEYS } from "@/components/persona/personas";
import type { RawGitHubData } from "@/lib/github/types";
import type { WrappedStats } from "@/lib/stats/types";
import { Waiting } from "../primitives";
import { SharePanel } from "../SharePanel";
import type { StorySlide } from "../Story";
import { WithCommitSample } from "../WithCommitSample";

// Slide 10 (US-13), last of both stories: the share card and the share buttons. The card
// shows the persona chosen with the commit sample, so its key and description wait for it.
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

  const panel = (sampled: WrappedStats) => {
    const content = cardContent(sampled, card, format);
    const alt = [
      content.eyebrow,
      ...(content.persona
        ? [content.persona.label, content.persona.name]
        : [content.quiet]),
      ...content.numbers.map((number) => `${number.value} ${number.label}`),
    ].join(". ");
    return (
      <SharePanel
        colour={sampled.persona ? PERSONA_KEYS[sampled.persona.id] : "green"}
        login={sampled.username}
        year={sampled.year}
        imageUrl={`/api/og/${locale}/${sampled.username}/${sampled.year}/story?v=${CARD_VERSION}`}
        alt={`${alt}.`}
        fileName={`git-wrapped-${sampled.username}-${sampled.year}.png`}
        title={story("title", {
          username: sampled.username,
          year: sampled.year,
        })}
        headline={t("headline", { year: sampled.year, progress })}
      />
    );
  };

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
