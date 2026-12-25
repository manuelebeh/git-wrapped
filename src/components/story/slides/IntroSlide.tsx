import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { displaySize } from "@/lib/design/fit";
import type { WrappedStats } from "@/lib/stats/types";
import { ASSET_TAGS } from "../InlineAsset";
import { Body, Reveal } from "../primitives";
import type { StorySlide } from "../Story";

// Slide 1 (US-04): who and which year; "so far" for the current year.
export async function introSlide(stats: WrappedStats): Promise<StorySlide> {
  const t = await getTranslations("Slides.intro");
  const name = stats.name?.trim() || stats.username;
  const longestWord = Math.max(...name.split(/\s+/).map((word) => word.length));
  const values = {
    name,
    year: stats.year,
    progress: stats.inProgress ? "yes" : "no",
  };
  return {
    id: "intro",
    chapter: "activity",
    art: "ripples",
    duration: 4000,
    label: t("label", values),
    content: (
      <>
        <Reveal>
          <Image
            src={stats.avatarUrl}
            alt=""
            width={240}
            height={240}
            priority
            className="size-[26cqw] rounded-full ring-[1cqw] ring-key"
          />
        </Reveal>
        <Reveal order={1}>
          <p className="type-display-light text-headline mt-[7cqw] text-center">
            {t("eyebrow", values)}
          </p>
        </Reveal>
        <Reveal order={2}>
          <h2
            className="type-display mt-[2cqw] text-center text-balance"
            style={{ fontSize: displaySize(longestWord, 14) }}
          >
            {name}
          </h2>
        </Reveal>
        <Body>{t.rich("body", ASSET_TAGS)}</Body>
      </>
    ),
  };
}
