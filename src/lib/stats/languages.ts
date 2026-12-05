import type { RawGitHubData } from "@/lib/github/types";
import type { Language, Languages, TopRepository } from "./types";

// Languages and repositories (docs/stats.md §5). Pure functions: no fetch, no clock.

const TOP_LANGUAGES = 5;
const TOP_REPOSITORIES = 5;

/**
 * S-16 before the top 5 cut: every language with its share (0 to 1) of the commit contributions
 * of the repositories that have a primary language. Share descending, ties by name ascending.
 */
export function languageShares(raw: RawGitHubData): Language[] {
  const weights = new Map<string, { color: string | null; weight: number }>();
  let total = 0;
  for (const { contributions, repository } of raw.contributions
    .commitContributionsByRepository) {
    const language = repository.primaryLanguage;
    if (!language) continue;
    const entry = weights.get(language.name);
    if (entry) entry.weight += contributions.totalCount;
    else
      weights.set(language.name, {
        color: language.color,
        weight: contributions.totalCount,
      });
    total += contributions.totalCount;
  }
  if (total === 0) return [];
  return [...weights]
    .map(([name, { color, weight }]) => ({
      name,
      color,
      share: weight / total,
    }))
    .sort((a, b) => b.share - a.share || a.name.localeCompare(b.name, "en"));
}

/** S-16: the 5 languages with the highest share; `otherShare` is the sum of the others. */
export function computeLanguages(raw: RawGitHubData): Languages {
  const all = languageShares(raw);
  return {
    top: all.slice(0, TOP_LANGUAGES),
    otherShare: all
      .slice(TOP_LANGUAGES)
      .reduce((sum, language) => sum + language.share, 0),
  };
}

/** S-17: the 5 repositories with the most commit contributions; ties by `owner/name` ascending. */
export function computeTopRepositories(raw: RawGitHubData): TopRepository[] {
  return [...raw.contributions.commitContributionsByRepository]
    .sort(
      (a, b) =>
        b.contributions.totalCount - a.contributions.totalCount ||
        a.repository.nameWithOwner.localeCompare(
          b.repository.nameWithOwner,
          "en",
        ),
    )
    .slice(0, TOP_REPOSITORIES)
    .map(({ contributions, repository }) => ({
      nameWithOwner: repository.nameWithOwner,
      url: repository.url,
      commits: contributions.totalCount,
      primaryLanguage: repository.primaryLanguage?.name ?? null,
    }));
}

/** S-18: stars gained in the period; null when the star history is not available. */
export function computeStarsGained(raw: RawGitHubData): number | null {
  if (raw.stars === null) return null;
  return raw.stars.reduce((sum, repository) => sum + repository.gained, 0);
}
