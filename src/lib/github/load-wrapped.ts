import "server-only";
import { isValidUsername } from "../username";
import { parseAchievements } from "./achievements";
import { githubGraphQL, githubREST } from "./client";
import {
  GitHubApiError,
  GitHubError,
  GitHubNotFoundError,
  GitHubRateLimitError,
} from "./errors";
import { countPushes, type PushEventLike } from "./pushes";
import {
  GITHUB_COMMITTER_EMAIL,
  HOURS_REPOSITORIES,
  OWNER_TYPE_QUERY,
  PULL_REQUEST_COMMITS_QUERY,
  repositoryCommitsQuery,
  repositoryRef,
  type TimeRange,
  WRAPPED_QUERY,
} from "./queries";
import type {
  CommitSampleResult,
  RawContributions,
  RawFirstRepository,
  RawGitHubData,
  RawRepositoryContribution,
  RawRepositoryStars,
  RawTrophy,
  WrappedResult,
} from "./types";
export interface Period {
  from: string;
  to: string;
}

interface OwnedRepository {
  nameWithOwner: string;
  stargazerCount: number;
  createdAt: string;
}

interface OriginNode {
  nameWithOwner: string;
  url: string;
  createdAt: string;
  primaryLanguage: { name: string } | null;
}

interface WrappedResponse {
  user: {
    id: string;
    login: string;
    name: string | null;
    avatarUrl: string;
    createdAt: string;
    repositories: { nodes: OwnedRepository[] };
    origin?: { nodes: (OriginNode | null)[] };
    year: RawContributions;
    previous: { contributionCalendar: { totalContributions: number } };
  } | null;
}

interface SampledCommit {
  oid: string;
  author: { date: string | null; user: { login: string } | null } | null;
  committer: { email: string | null } | null;
}

interface PullRequestCommitsResponse {
  user: {
    contributionsCollection: {
      pullRequestContributions: {
        nodes: {
          pullRequest: {
            commits: { nodes: { commit: SampledCommit }[] };
          } | null;
        }[];
      };
    };
  } | null;
}

/** r{i}: one repository each. */
type RepositoryCommitsResponse = Record<
  string,
  {
    defaultBranchRef: {
      target: Record<string, { nodes: SampledCommit[] }> | null;
    } | null;
  } | null
>;

/** One week of GET /repos/{owner}/{repo}/stargazers/history; `days` start on Sunday. */
export interface StarHistoryWeek {
  week: number;
  total: number;
  days: number[];
}

/** Weeks per page of the star history, and the most pages read per repository (S-18). */
const STAR_HISTORY_WEEKS_PER_PAGE = 30;
export const STAR_HISTORY_MAX_PAGES = 6;
const DAY_MS = 86_400_000;

/**
 * Fetches the raw data of a Wrapped, without cache (fetch-wrapped.ts adds it).
 * GitHub errors become a status; anything else (a bug) is thrown.
 *
 * The main query, then the star history of the owned repositories in parallel.
 * The commit sample of S-15 is loaded apart: loadCommitSample.
 */
export async function loadWrapped(
  login: string,
  year: number,
  now: Date,
): Promise<WrappedResult> {
  try {
    return await load(login, year, now);
  } catch (error) {
    return failure(error);
  }
}

/**
 * S-15 sample, in parallel: commits of the user's pull requests of the period, and commits on
 * the default branch of the repositories with the most commit contributions (S-17).
 */
export async function loadCommitSample(
  login: string,
  authorId: string,
  period: Period,
  repositories: string[],
): Promise<CommitSampleResult> {
  const [prResult, repoResult] = await Promise.allSettled([
    loadPullRequestCommits(login, period),
    loadRepositoryCommits(
      authorId,
      repositories.slice(0, HOURS_REPOSITORIES),
      period,
    ),
  ]);
  const rejections = [prResult, repoResult].filter(
    (result): result is PromiseRejectedResult => result.status === "rejected",
  );
  for (const rejection of rejections) {
    if (!(rejection.reason instanceof GitHubError)) throw rejection.reason;
  }
  if (rejections.length === 2) {
    const rateLimit = rejections.find(
      (rejection) => rejection.reason instanceof GitHubRateLimitError,
    );
    return failure((rateLimit ?? rejections[0]).reason);
  }
  const pullRequestCommits =
    prResult.status === "fulfilled" ? prResult.value : [];
  const repositoryCommits =
    repoResult.status === "fulfilled" ? repoResult.value : [];
  return {
    status: "ok",
    commitDates: sampleCommitDates(
      login,
      period,
      repositoryCommits,
      pullRequestCommits,
    ),
  };
}

function failure(
  error: unknown,
): { status: "rate-limited"; resetAt: string } | { status: "error" } {
  if (error instanceof GitHubRateLimitError) {
    return { status: "rate-limited", resetAt: error.resetAt.toISOString() };
  }
  if (error instanceof GitHubError) return { status: "error" };
  throw error;
}

async function load(
  login: string,
  year: number,
  now: Date,
): Promise<WrappedResult> {
  const period = periodOf(year, now);
  const previousPeriod = previousPeriodOf(period);

  let response: WrappedResponse;
  try {
    response = await githubGraphQL<WrappedResponse>({
      name: "wrapped",
      query: WRAPPED_QUERY,
      variables: {
        login,
        from: period.from,
        to: period.to,
        previousFrom: previousPeriod.from,
        previousTo: previousPeriod.to,
      },
    });
  } catch (error) {
    if (error instanceof GitHubNotFoundError) return ownerStatus(login);
    throw error;
  }
  const user = response.user;
  if (!user) return ownerStatus(login);

  // The REST limit runs out before the GraphQL one (architecture §5): without the star
  // history the Wrapped still shows, with S-18 missing.
  const pushesPromise = loadPushes(user.login, period, now);
  const trophiesPromise = loadTrophies(user.login);

  let stars: RawRepositoryStars[] | null = null;
  let partial = false;
  try {
    stars = await loadStars(user.repositories.nodes, period, now);
  } catch (error) {
    if (!(error instanceof GitHubRateLimitError)) {
      await Promise.allSettled([pushesPromise, trophiesPromise]);
      throw error;
    }
    partial = true;
  }
  const [pushes, trophies] = await Promise.all([
    pushesPromise,
    trophiesPromise,
  ]);

  const data: RawGitHubData = {
    id: user.id,
    login: user.login,
    name: user.name,
    avatarUrl: user.avatarUrl,
    createdAt: user.createdAt,
    period,
    previousPeriod,
    contributions: user.year,
    previousTotal: user.previous.contributionCalendar.totalContributions,
    stars,
    topStars: sumTopStars(user.repositories.nodes),
    firstRepository: mapOrigin(user.origin?.nodes.find((node) => node) ?? null),
    pushes,
    trophies,
  };
  return partial
    ? { status: "ok", data, partial: true }
    : { status: "ok", data };
}

/** Year Y up to its end, or up to now for the current year (stats §1). */
export function periodOf(year: number, now: Date): Period {
  const end = new Date(Date.UTC(year, 11, 31, 23, 59, 59));
  const to = now < end ? now : end;
  return { from: iso(new Date(Date.UTC(year, 0, 1))), to: iso(to) };
}

/** The same dates one year earlier; February 29 becomes February 28 (S-08). */
export function previousPeriodOf(period: Period): Period {
  return { from: shiftYearBack(period.from), to: shiftYearBack(period.to) };
}

/** One range per month of the period, the last one cut at the end of the period (S-15). */
export function monthsOf(period: Period): TimeRange[] {
  const from = new Date(period.from);
  const to = new Date(period.to);
  const months: TimeRange[] = [];
  for (let month = from.getUTCMonth(); ; month++) {
    const since = new Date(Date.UTC(from.getUTCFullYear(), month, 1));
    if (since > to) break;
    const monthEnd = new Date(
      Date.UTC(from.getUTCFullYear(), month + 1, 1) - 1000,
    );
    months.push({
      since: iso(since),
      until: iso(monthEnd < to ? monthEnd : to),
    });
  }
  return months;
}

/** The repositories with the most commit contributions; ties in `owner/name` order (S-17). */
export function topRepositories(
  repositories: RawRepositoryContribution[],
  count: number,
): RawRepositoryContribution[] {
  return [...repositories]
    .sort(
      (a, b) =>
        b.contributions.totalCount - a.contributions.totalCount ||
        a.repository.nameWithOwner.localeCompare(
          b.repository.nameWithOwner,
          "en",
        ),
    )
    .slice(0, count);
}

/**
 * S-15 sample: commits of the period, deduplicated by id, sorted. Left out: commits created by
 * GitHub (squash and merge on the web), whose date is the merge time in UTC, and pull request
 * commits authored by someone else.
 */
export function sampleCommitDates(
  login: string,
  period: Period,
  repositoryCommits: SampledCommit[],
  pullRequestCommits: SampledCommit[],
): string[] {
  const from = Date.parse(period.from);
  const to = Date.parse(period.to);
  const author = login.toLowerCase();
  const dates = new Map<string, string>();
  const keep = (commit: SampledCommit, checkAuthor: boolean) => {
    const date = commit.author?.date;
    if (!date || commit.committer?.email === GITHUB_COMMITTER_EMAIL) return;
    if (checkAuthor && commit.author?.user?.login.toLowerCase() !== author)
      return;
    const time = Date.parse(date);
    if (time >= from && time <= to) dates.set(commit.oid, date);
  };
  for (const commit of repositoryCommits) keep(commit, false);
  for (const commit of pullRequestCommits) keep(commit, true);
  return [...dates.values()].sort();
}

async function ownerStatus(login: string): Promise<WrappedResult> {
  try {
    const { repositoryOwner } = await githubGraphQL<{
      repositoryOwner: { __typename: string } | null;
    }>({ name: "owner-type", query: OWNER_TYPE_QUERY, variables: { login } });
    return repositoryOwner?.__typename === "Organization"
      ? { status: "organization" }
      : { status: "not-found" };
  } catch (error) {
    if (error instanceof GitHubNotFoundError) return { status: "not-found" };
    throw error;
  }
}

async function loadPullRequestCommits(
  login: string,
  period: Period,
): Promise<SampledCommit[]> {
  const response = await githubGraphQL<PullRequestCommitsResponse>({
    name: "pull-request-commits",
    query: PULL_REQUEST_COMMITS_QUERY,
    variables: { login, from: period.from, to: period.to },
  });
  const nodes =
    response.user?.contributionsCollection.pullRequestContributions.nodes ?? [];
  return nodes.flatMap(({ pullRequest }) =>
    (pullRequest?.commits.nodes ?? []).map(({ commit }) => commit),
  );
}

async function loadRepositoryCommits(
  authorId: string,
  repositories: string[],
  period: Period,
): Promise<SampledCommit[]> {
  if (repositories.length === 0) return [];
  const months = monthsOf(period);
  const { query, variables } = repositoryCommitsQuery({
    repositories: repositories.map(repositoryRef),
    months,
    authorId,
  });
  const response = await githubGraphQL<RepositoryCommitsResponse>({
    name: "repository-commits",
    query,
    variables,
    allowPartial: true,
  });
  return repositories.flatMap((_repository, i) => {
    const target = response[`r${i}`]?.defaultBranchRef?.target;
    return months.flatMap((_month, j) => target?.[`m${j}`]?.nodes ?? []);
  });
}

const EVENT_PAGES = 3;
const EVENTS_PER_PAGE = 100;
const EVENTS_RETENTION_DAYS = 90;

function mapOrigin(node: OriginNode | null): RawFirstRepository | null {
  if (!node?.nameWithOwner || !node.createdAt || !node.url) return null;
  return {
    nameWithOwner: node.nameWithOwner,
    url: node.url,
    createdAt: node.createdAt,
    language: node.primaryLanguage?.name ?? null,
  };
}

/** Public pushes GitHub still lists. A failure leaves the line off the slide. */
async function loadPushes(
  login: string,
  period: Period,
  now: Date,
): Promise<{ count: number; complete: boolean } | null> {
  if (!isValidUsername(login)) return null;
  if (now.getTime() - Date.parse(period.to) > EVENTS_RETENTION_DAYS * DAY_MS) {
    return { count: 0, complete: false };
  }
  try {
    const from = Date.parse(period.from);
    const events: PushEventLike[] = [];
    let capped = false;
    for (let page = 1; page <= EVENT_PAGES; page++) {
      const batch = await githubREST<PushEventLike[]>({
        name: "public-events",
        path: `/users/${encodeURIComponent(login)}/events/public?per_page=${EVENTS_PER_PAGE}&page=${page}`,
      });
      if (!Array.isArray(batch) || batch.length === 0) break;
      events.push(...batch);
      if (
        batch.some((event) => {
          if (!event.created_at) return false;
          const time = Date.parse(event.created_at);
          return !Number.isNaN(time) && time <= from;
        })
      ) {
        break;
      }
      if (batch.length < EVENTS_PER_PAGE) break;
      if (page === EVENT_PAGES) capped = true;
    }
    return countPushes(events, period, capped);
  } catch (error) {
    if (error instanceof GitHubError) return null;
    throw error;
  }
}

/** Achievements printed on the public profile. A failure leaves the slide out. */
async function loadTrophies(login: string): Promise<RawTrophy[]> {
  if (!isValidUsername(login)) return [];
  try {
    const response = await fetch(
      `https://github.com/${encodeURIComponent(login)}`,
      {
        headers: { "User-Agent": "git-wrapped" },
        signal: AbortSignal.timeout(8_000),
      },
    );
    if (!response.ok) return [];
    return parseAchievements(await response.text()).slice(0, 8);
  } catch {
    return [];
  }
}

/** S-27: all-time stars over the top owned public repositories read for S-18; null without any. */
export function sumTopStars(
  repositories: { stargazerCount: number }[],
): number | null {
  if (repositories.length === 0) return null;
  return repositories.reduce(
    (sum, repository) => sum + repository.stargazerCount,
    0,
  );
}

/**
 * S-18: stars received in the period by the most starred owned public repositories, from the
 * weekly star history (the list of stargazers is restricted to repository admins). Only
 * repositories with stars that existed during the period are read; pages are fetched in parallel.
 * A failure here leaves S-18 out instead of failing the Wrapped; rate limits still fail it.
 */
async function loadStars(
  repositories: OwnedRepository[],
  period: Period,
  now: Date,
): Promise<RawRepositoryStars[] | null> {
  if (repositories.length === 0) return null;
  const pages = starHistoryPages(period, now);
  if (pages === null) return null;

  try {
    return await Promise.all(
      repositories.map(async (repository) => {
        const read =
          repository.stargazerCount > 0 &&
          Date.parse(repository.createdAt) <= Date.parse(period.to);
        return {
          nameWithOwner: repository.nameWithOwner,
          gained: read
            ? await starsGained(repository.nameWithOwner, pages, period)
            : 0,
        };
      }),
    );
  } catch (error) {
    if (error instanceof GitHubNotFoundError || error instanceof GitHubApiError)
      return null;
    throw error;
  }
}

/** Pages of 30 weeks, newest first, needed to reach the start of the period; null beyond the limit. */
export function starHistoryPages(period: Period, now: Date): number | null {
  const weeks =
    Math.ceil((now.getTime() - Date.parse(period.from)) / (7 * DAY_MS)) + 1;
  const pages = Math.ceil(weeks / STAR_HISTORY_WEEKS_PER_PAGE);
  return pages <= STAR_HISTORY_MAX_PAGES ? pages : null;
}

async function starsGained(
  nameWithOwner: string,
  pages: number,
  period: Period,
): Promise<number> {
  const { owner, name } = repositoryRef(nameWithOwner);
  const path = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/stargazers/history`;
  const responses = await Promise.all(
    Array.from({ length: pages }, (_, i) =>
      githubREST<StarHistoryWeek[]>({
        name: "star-history",
        path: `${path}?per_page=${STAR_HISTORY_WEEKS_PER_PAGE}&page=${i + 1}`,
      }),
    ),
  );
  return countStarsInPeriod(responses.flat(), period);
}

/** Sums the stars of the days of the period; GitHub's days are taken as UTC days. */
export function countStarsInPeriod(
  weeks: StarHistoryWeek[],
  period: Period,
): number {
  const first = period.from.slice(0, 10);
  const last = period.to.slice(0, 10);
  let total = 0;
  for (const { week, days } of weeks) {
    days.forEach((count, i) => {
      const day = new Date(week * 1000 + i * DAY_MS).toISOString().slice(0, 10);
      if (day >= first && day <= last) total += count;
    });
  }
  return total;
}

function shiftYearBack(value: string): string {
  const date = new Date(value);
  const year = date.getUTCFullYear() - 1;
  const month = date.getUTCMonth();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return iso(
    new Date(
      Date.UTC(
        year,
        month,
        Math.min(date.getUTCDate(), lastDay),
        date.getUTCHours(),
        date.getUTCMinutes(),
        date.getUTCSeconds(),
      ),
    ),
  );
}

/** ISO 8601 in UTC without milliseconds, as GitHub expects. */
function iso(date: Date): string {
  return `${date.toISOString().slice(0, 19)}Z`;
}
