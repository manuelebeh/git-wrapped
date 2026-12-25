import { getTranslations } from "next-intl/server";
import type { WrappedStats } from "@/lib/stats/types";
import { ASSET_MARKUP, ASSET_TAGS, plain } from "../InlineAsset";
import { Headline, Reveal, SoundCue } from "../primitives";
import type { StorySlide } from "../Story";

// Achievements GitHub shows on the public profile.
export async function trophiesSlide(
  stats: WrappedStats,
): Promise<StorySlide | null> {
  const trophies = stats.portrait.trophies.slice(0, 6);
  if (trophies.length === 0) return null;
  const t = await getTranslations("Slides.trophies");
  const detail = (tier: string, times: string | null) =>
    t("detail", { tier, times: times ? ` ${times}` : "" });

  return {
    id: "trophies",
    chapter: "you",
    art: "blobs",
    duration: 6000,
    label: [
      `${plain(t.markup("title", ASSET_MARKUP))}.`,
      ...trophies.map(
        (trophy) =>
          `${trophy.name}, ${detail(trophy.tier ?? "default", trophy.times)}.`,
      ),
    ].join(" "),
    content: (
      <>
        <Reveal>
          <Headline>{t.rich("title", ASSET_TAGS)}</Headline>
        </Reveal>
        <ul className="mt-[8cqw] grid w-full grid-cols-2 gap-[4cqw]">
          {trophies.map((trophy, i) => (
            <Reveal
              as="li"
              key={trophy.slug}
              order={i + 1}
              className="flex flex-col items-center text-center"
            >
              <SoundCue cue="pop" index={i} delay={((i + 1) * 100) / 1000} />
              <span className="type-display text-[4.4cqw] text-balance">
                {trophy.name}
              </span>
              <span className="type-text text-caption mt-[1.5cqw] opacity-80">
                {detail(trophy.tier ?? "default", trophy.times)}
              </span>
            </Reveal>
          ))}
        </ul>
      </>
    ),
  };
}
