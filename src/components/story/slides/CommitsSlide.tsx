import { getFormatter, getTranslations } from "next-intl/server";
import type { WrappedStats } from "@/lib/stats/types";
import { Body, CountUp } from "../primitives";
import type { StorySlide } from "../Story";

// Commits of the year, plus the public pushes GitHub still lists.
export async function commitsSlide(
  stats: WrappedStats,
): Promise<StorySlide | null> {
  const commits = stats.totals.commits;
  const pushes = stats.portrait.pushes;
  if (commits === 0 && !(pushes && pushes.count > 0)) return null;
  const t = await getTranslations("Slides.commits");
  const format = await getFormatter();
  const pushKey =
    pushes === null || (pushes.count === 0 && !pushes.complete)
      ? null
      : pushes.count === 0
        ? "pushesNone"
        : pushes.complete
          ? "pushes"
          : "pushesPartial";
  const pushValues = { count: pushes?.count ?? 0 };

  return {
    id: "commits",
    chapter: "activity",
    art: "rings",
    duration: 5200,
    label: [
      `${format.number(commits)} ${t("body", { count: commits })}.`,
      pushKey ? t(pushKey, pushValues) : "",
    ]
      .filter(Boolean)
      .join(" "),
    content: (
      <>
        <CountUp value={commits} />
        <Body delay={1400}>{t("body", { count: commits })}</Body>
        {pushKey ? <Body delay={2300}>{t(pushKey, pushValues)}</Body> : null}
      </>
    ),
  };
}
