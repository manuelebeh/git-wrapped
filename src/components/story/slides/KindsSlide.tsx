import { getTranslations } from "next-intl/server";
import { shortRepoName } from "@/lib/stats/portrait";
import type { WrappedStats } from "@/lib/stats/types";
import { Body, Data, Headline, RankRow, Reveal } from "../primitives";
import type { StorySlide } from "../Story";

// Project kinds, then the uncommon ones that make the year particular.
export async function kindsSlide(
  stats: WrappedStats,
): Promise<StorySlide | null> {
  const { kinds, uncommon } = stats.portrait;
  if (kinds.length === 0) return null;
  const t = await getTranslations("Slides.kinds");
  const kindName = {
    interface: t("names.interface"),
    mobile: t("names.mobile"),
    systems: t("names.systems"),
    lab: t("names.lab"),
    games: t("names.games"),
    chain: t("names.chain"),
    words: t("names.words"),
    other: t("names.other"),
  };
  const shown = kinds.slice(0, 4);
  const names = uncommon
    .map((project) => shortRepoName(project.nameWithOwner, stats.username))
    .join(", ");
  const detail = uncommon
    .map((project) => project.language ?? t("unlisted"))
    .join(" · ");
  const closing =
    uncommon.length > 0
      ? t.markup("special", { names, detail, data: (c) => c })
      : t("classic");

  return {
    id: "kinds",
    chapter: "code",
    art: "blobs",
    duration: 6400,
    label: [
      `${t("title")}.`,
      ...shown.map(
        (kind) => `${kindName[kind.id]}, ${t("row", { count: kind.commits })}.`,
      ),
      closing,
    ].join(" "),
    content: (
      <>
        <Reveal>
          <Headline>{t("title")}</Headline>
        </Reveal>
        <ol className="mt-[7cqw] w-full">
          {shown.map((kind, i) => (
            <Reveal key={kind.id} order={i + 1}>
              <RankRow
                rank={i + 1}
                name={kindName[kind.id]}
                value={t("row", { count: kind.commits })}
              />
            </Reveal>
          ))}
        </ol>
        <Body delay={1500}>
          {uncommon.length > 0
            ? t.rich("special", {
                names,
                detail,
                data: (chunks) => <Data>{chunks}</Data>,
              })
            : t("classic")}
        </Body>
      </>
    ),
  };
}
