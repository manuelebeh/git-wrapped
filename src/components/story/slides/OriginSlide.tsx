import { getFormatter, getTranslations } from "next-intl/server";
import { displaySize } from "@/lib/design/fit";
import { shortRepoName } from "@/lib/stats/portrait";
import type { WrappedStats } from "@/lib/stats/types";
import { ASSET_MARKUP, ASSET_TAGS, plain } from "../InlineAsset";
import { Body, Data, Headline, Reveal } from "../primitives";
import type { StorySlide } from "../Story";

// The first public repository, with the day it appeared.
export async function originSlide(
  stats: WrappedStats,
): Promise<StorySlide | null> {
  const first = stats.portrait.firstRepository;
  if (!first) return null;
  const t = await getTranslations("Slides.origin");
  const format = await getFormatter();
  const name = shortRepoName(first.nameWithOwner, stats.username);
  const date = format.dateTime(new Date(first.createdAt), {
    dateStyle: "long",
    timeZone: "UTC",
  });
  const values = { name, date };
  return {
    id: "origin",
    chapter: "you",
    art: "ripples",
    duration: 5600,
    label: `${plain(t.markup("title", ASSET_MARKUP))}. ${t.markup("body", { ...values, data: (c) => c })}`,
    content: (
      <>
        <Reveal>
          <Headline>{t.rich("title", ASSET_TAGS)}</Headline>
        </Reveal>
        <Reveal order={1}>
          <p
            className="type-display mt-[6cqw] text-center text-balance"
            style={{ fontSize: displaySize(name.length, 11) }}
          >
            {name}
          </p>
        </Reveal>
        <Body delay={1400}>
          {t.rich("body", {
            ...values,
            data: (chunks) => <Data>{chunks}</Data>,
          })}
        </Body>
      </>
    ),
  };
}
