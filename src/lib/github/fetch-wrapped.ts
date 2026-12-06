import "server-only";
import { cacheLife } from "next/cache";
import { loadCommitSample, loadWrapped, topRepositories } from "./load-wrapped";
import { HOURS_REPOSITORIES } from "./queries";
import type { CommitSampleResult, RawGitHubData, WrappedResult } from "./types";

/**
 * Raw data of a Wrapped, cached by login (case-insensitive) and year (architecture §5):
 * - found users for hours, so a change of the profile setting shows up the same day (US-02);
 *   minutes when the star history was rate limited, so the stars come back soon;
 * - unknown logins and organizations for minutes;
 * - rate limits and GitHub errors for seconds, so a retry soon reaches GitHub again.
 */
export async function fetchWrapped(
  username: string,
  year: number,
): Promise<WrappedResult> {
  return fetchWrappedCached(username.toLowerCase(), year);
}

async function fetchWrappedCached(
  login: string,
  year: number,
): Promise<WrappedResult> {
  "use cache";
  const result = await loadWrapped(login, year, new Date());
  switch (result.status) {
    case "ok":
      // Without the star history (rate limited): retried within the hour.
      if (result.partial) cacheLife("minutes");
      else cacheLife("hours");
      break;
    case "not-found":
    case "organization":
      cacheLife("minutes");
      break;
    default:
      cacheLife("seconds");
  }
  return result;
}

/**
 * Commit sample of S-15 for a Wrapped fetched with fetchWrapped. Slower than the rest, so the
 * page streams it: the first slides do not wait for it (architecture §4). Cached like fetchWrapped.
 */
export async function fetchCommitSample(
  data: RawGitHubData,
): Promise<CommitSampleResult> {
  const repositories = topRepositories(
    data.contributions.commitContributionsByRepository,
    HOURS_REPOSITORIES,
  ).map((entry) => entry.repository.nameWithOwner);
  return fetchCommitSampleCached(
    data.login,
    data.id,
    data.period,
    repositories,
  );
}

async function fetchCommitSampleCached(
  login: string,
  authorId: string,
  period: { from: string; to: string },
  repositories: string[],
): Promise<CommitSampleResult> {
  "use cache";
  const result = await loadCommitSample(login, authorId, period, repositories);
  if (result.status === "ok") cacheLife("hours");
  else cacheLife("seconds");
  return result;
}
