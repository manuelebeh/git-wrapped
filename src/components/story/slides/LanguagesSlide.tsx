import { getFormatter, getTranslations } from "next-intl/server";
import type { WrappedStats } from "@/lib/stats/types";
import { ASSET_MARKUP, ASSET_TAGS, plain } from "../InlineAsset";
import { Data, Headline, RankRow, Reveal } from "../primitives";
import type { StorySlide } from "../Story";

// Slide 7 (US-10): the top 5 languages with their share (S-16). Bars use the key, not the
// GitHub language colours: one key colour per slide (design §2).
export async function languagesSlide(
  stats: WrappedStats,
): Promise<StorySlide | null> {
  const { top, otherShare } = stats.languages;
  if (top.length === 0) return null;
  const t = await getTranslations("Slides.languages");
  const format = await getFormatter();
  const percent = (share: number) =>
    format.number(share, { style: "percent", maximumFractionDigits: 0 });
  const best = top[0].share;

  return {
    id: "languages",
    chapter: "code",
    art: "blobs",
    duration: 5500,
    label: `${plain(t.markup("title", { ...ASSET_MARKUP, name: top[0].name, data: (c) => c }))}. ${top
      .map(
        (language, i) =>
          `${i + 1}. ${language.name}, ${percent(language.share)}`,
      )
      .join(". ")}.`,
    content: (
      <>
        <Reveal>
          <Headline>
            {t.rich("title", {
              ...ASSET_TAGS,
              name: top[0].name,
              data: (chunks) => <Data>{chunks}</Data>,
            })}
          </Headline>
        </Reveal>
        <ol className="mt-[8cqw] w-full">
          {top.map((language, i) => (
            <Reveal key={language.name} order={i + 1}>
              <RankRow
                rank={i + 1}
                name={language.name}
                value={percent(language.share)}
                detail={
                  <span
                    aria-hidden="true"
                    className="mt-[1.5cqw] block h-[1.4cqw] rounded-full bg-key"
                    style={{
                      width: `${Math.max(4, (language.share / best) * 100)}%`,
                    }}
                  />
                }
              />
            </Reveal>
          ))}
        </ol>
        {otherShare >= 0.01 ? (
          <Reveal order={top.length + 1}>
            <p className="type-text text-caption mt-[3cqw] opacity-80">
              {t("other", { share: percent(otherShare) })}
            </p>
          </Reveal>
        ) : null}
      </>
    ),
  };
}
