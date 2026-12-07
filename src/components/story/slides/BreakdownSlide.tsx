import { getFormatter, getTranslations } from "next-intl/server";
import type { WrappedStats } from "@/lib/stats/types";
import { ASSET_MARKUP, ASSET_TAGS, plain } from "../InlineAsset";
import { Body, Data, Headline, Reveal } from "../primitives";
import { StatList, type StatRowData } from "../StatList";
import type { StorySlide } from "../Story";

// Slide 3 (US-06): commits, pull requests, issues, reviews (S-02 to S-05) and the public
// pushes GitHub still lists, in one divided list with bars, then the private contributions
// (S-07) as "of which private" when the user shows them.
export async function breakdownSlide(stats: WrappedStats): Promise<StorySlide> {
  const t = await getTranslations("Slides.breakdown");
  const labels = await getTranslations("Replay");
  const format = await getFormatter();
  const { commits, pullRequests, issues, reviews, restricted, contributions } =
    stats.totals;
  const pushes = stats.portrait.pushes;
  const counts: Omit<StatRowData, "value" | "share">[] = [
    {
      id: "commits",
      icon: "commit",
      tone: "violet",
      label: labels("commitsLabel"),
    },
    { id: "pulls", icon: "pull", tone: "magenta", label: labels("pullsLabel") },
    {
      id: "issues",
      icon: "issue",
      tone: "ember",
      label: labels("issuesLabel"),
    },
    {
      id: "reviews",
      icon: "review",
      tone: "teal",
      label: labels("reviewsLabel"),
    },
  ];
  const values = [commits, pullRequests, issues, reviews];
  const raw = counts.map((row, i) => ({ ...row, count: values[i] }));
  if (pushes && pushes.count > 0)
    raw.push({
      id: "pushes",
      icon: "rocket",
      tone: "blue",
      label: labels("pushesLabel"),
      count: pushes.count,
    });
  const max = Math.max(...raw.map((row) => row.count), 1);
  const rows: StatRowData[] = raw.map(({ count, ...row }) => ({
    ...row,
    value: format.number(count),
    share: count / max,
  }));
  const privateValues = {
    count: restricted,
    total: format.number(contributions),
  };

  return {
    id: "breakdown",
    chapter: "activity",
    art: "rings",
    duration: restricted > 0 ? 7000 : 6000,
    label: [
      plain(t.markup("title", ASSET_MARKUP)),
      ...rows.map((row) => `${row.label}: ${row.value}`),
      restricted > 0
        ? t.markup("private", { ...privateValues, data: (c) => c })
        : "",
    ]
      .filter(Boolean)
      .join(". ")
      .replace(/\.?$/, "."),
    content: (
      <>
        <Reveal>
          <Headline>{t.rich("title", ASSET_TAGS)}</Headline>
        </Reveal>
        <StatList rows={rows} />
        {restricted > 0 ? (
          <Body delay={1700}>
            {t.rich("private", {
              ...privateValues,
              data: (chunks) => <Data>{chunks}</Data>,
            })}
          </Body>
        ) : null}
      </>
    ),
  };
}
