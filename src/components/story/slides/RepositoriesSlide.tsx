import { getTranslations } from "next-intl/server";
import type { WrappedStats } from "@/lib/stats/types";
import { ASSET_MARKUP, ASSET_TAGS, plain } from "../InlineAsset";
import { Body, Data, Headline, RankRow, Reveal } from "../primitives";
import type { StorySlide } from "../Story";

// Slide 8 (US-11): the top repositories (S-17), repositories created (S-06) and stars
// gained (S-18) when available.
export async function repositoriesSlide(
  stats: WrappedStats,
): Promise<StorySlide | null> {
  const repositories = stats.topRepositories;
  const created = stats.totals.newRepositories;
  const stars = stats.starsGained;
  if (repositories.length === 0 && created === 0 && !stars) return null;
  const t = await getTranslations("Slides.repositories");
  // Owned repositories show their name only; others keep owner/name.
  const display = (nameWithOwner: string) => {
    const [owner, name] = nameWithOwner.split("/");
    return owner.toLowerCase() === stats.username.toLowerCase()
      ? name
      : nameWithOwner;
  };
  const extras = [
    created > 0
      ? t.rich("created", { count: created, data: (c) => <Data>{c}</Data> })
      : null,
    stars
      ? t.rich("stars", { count: stars, data: (c) => <Data>{c}</Data> })
      : null,
  ].filter(Boolean);
  const extrasLabel = [
    created > 0
      ? t.markup("created", { count: created, data: (c) => c })
      : null,
    stars ? t.markup("stars", { count: stars, data: (c) => c }) : null,
  ].filter(Boolean);

  return {
    id: "repositories",
    chapter: "code",
    art: "blobs",
    duration: 6000,
    label: [
      `${plain(t.markup("title", ASSET_MARKUP))}.`,
      ...repositories.map(
        (repo, i) =>
          `${i + 1}. ${display(repo.nameWithOwner)}, ${t("commits", { count: repo.commits })}.`,
      ),
      ...extrasLabel,
    ].join(" "),
    content: (
      <>
        <Reveal>
          <Headline>{t.rich("title", ASSET_TAGS)}</Headline>
        </Reveal>
        {repositories.length > 0 ? (
          <ol className="mt-[8cqw] w-full">
            {repositories.map((repo, i) => (
              <Reveal key={repo.nameWithOwner} order={i + 1}>
                <RankRow
                  rank={i + 1}
                  name={display(repo.nameWithOwner)}
                  value={t("commits", { count: repo.commits })}
                />
              </Reveal>
            ))}
          </ol>
        ) : null}
        {extras.map((line, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: two fixed lines
          <Body key={i} delay={1300 + i * 500}>
            {line}
          </Body>
        ))}
      </>
    ),
  };
}
