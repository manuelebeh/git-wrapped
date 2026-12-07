import { getFormatter, getTranslations } from "next-intl/server";
import { displaySize } from "@/lib/design/fit";
import { shortRepoName } from "@/lib/stats/portrait";
import type { WrappedStats } from "@/lib/stats/types";
import { Body, Data, Headline, Reveal } from "../primitives";
import type { StorySlide } from "../Story";

// The repository that absorbed the most commits, our stand-in for time spent.
export async function obsessionSlide(
  stats: WrappedStats,
): Promise<StorySlide | null> {
  const project = stats.portrait.longestProject;
  if (!project) return null;
  const t = await getTranslations("Slides.obsession");
  const format = await getFormatter();
  const name = shortRepoName(project.nameWithOwner, stats.username);
  const share = format.number(project.share, {
    style: "percent",
    maximumFractionDigits: 0,
  });
  const values = { name, share, count: project.commits };
  return {
    id: "obsession",
    chapter: "code",
    art: "blobs",
    duration: 5600,
    label: `${t("title")}. ${t.markup("body", { ...values, data: (c) => c })}`,
    content: (
      <>
        <Reveal>
          <Headline>{t("title")}</Headline>
        </Reveal>
        <Reveal order={1}>
          <p
            className="type-display mt-[6cqw] text-center text-balance"
            style={{ fontSize: displaySize(name.length, 12) }}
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
