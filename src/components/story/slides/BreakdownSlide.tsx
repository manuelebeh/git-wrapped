import { getFormatter, getTranslations } from "next-intl/server";
import { fitSize } from "@/lib/design/fit";
import type { WrappedStats } from "@/lib/stats/types";
import { Body, Data, Headline, Reveal } from "../primitives";
import type { StorySlide } from "../Story";

// Slide 3 (US-06): commits, pull requests, issues, reviews (S-02 to S-05), and the private
// contributions (S-07) as "of which private" when the user shows them.
export async function breakdownSlide(stats: WrappedStats): Promise<StorySlide> {
  const t = await getTranslations("Slides.breakdown");
  const format = await getFormatter();
  const { commits, pullRequests, issues, reviews, restricted, contributions } =
    stats.totals;
  const items = [
    { key: "commits", count: commits },
    { key: "pullRequests", count: pullRequests },
    { key: "issues", count: issues },
    { key: "reviews", count: reviews },
  ] as const;
  const widest = Math.max(
    ...items.map((item) => format.number(item.count).length),
  );
  const numberSize = fitSize(widest, 17, 0.64, 38);
  const privateValues = {
    count: restricted,
    total: format.number(contributions),
  };

  return {
    id: "breakdown",
    chapter: "activity",
    art: "rings",
    duration: restricted > 0 ? 6000 : 5000,
    label: [
      t("title"),
      ...items.map(
        (item) =>
          `${format.number(item.count)} ${t(item.key, { count: item.count })}`,
      ),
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
          <Headline>{t("title")}</Headline>
        </Reveal>
        <dl className="mt-[9cqw] grid w-full grid-cols-2 gap-x-[6cqw] gap-y-[8cqw]">
          {items.map((item, i) => (
            <Reveal key={item.key} order={i + 1}>
              <div className="flex flex-col-reverse items-center">
                <dt className="type-text text-body text-center">
                  {t(item.key, { count: item.count })}
                </dt>
                <dd className="type-hero" style={{ fontSize: numberSize }}>
                  {format.number(item.count)}
                </dd>
              </div>
            </Reveal>
          ))}
        </dl>
        {restricted > 0 ? (
          <Body delay={1300}>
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
