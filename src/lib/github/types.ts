// Raw GitHub data of a Wrapped, as fetched and cached. Plain serializable data:
// src/lib/stats turns it into WrappedStats. Field names follow the GraphQL API.

export interface RawContributionDay {
  /** YYYY-MM-DD, GitHub's calendar day. */
  date: string;
  contributionCount: number;
}

export interface RawRepositoryContribution {
  contributions: { totalCount: number };
  repository: {
    nameWithOwner: string;
    url: string;
    isPrivate: boolean;
    primaryLanguage: { name: string; color: string | null } | null;
  };
}

/** `contributionsCollection` for the period of year Y (stats §2). */
export interface RawContributions {
  totalCommitContributions: number;
  totalPullRequestContributions: number;
  totalIssueContributions: number;
  totalPullRequestReviewContributions: number;
  totalRepositoryContributions: number;
  restrictedContributionsCount: number;
  contributionCalendar: {
    totalContributions: number;
    weeks: { contributionDays: RawContributionDay[] }[];
  };
  commitContributionsByRepository: RawRepositoryContribution[];
}

/** Stars received in the period by one owned public repository (S-18). */
export interface RawRepositoryStars {
  nameWithOwner: string;
  /** Stars received during the days of the period, from GitHub's weekly star history. */
  gained: number;
}

export interface RawGitHubData {
  /** GitHub node id of the user, needed by the commit sample. */
  id: string;
  /** The login as GitHub spells it. */
  login: string;
  name: string | null;
  avatarUrl: string;
  createdAt: string;
  /** ISO 8601, UTC. `to` is the fetch time for the current year (stats §1). */
  period: { from: string; to: string };
  /** Same dates in Y−1 (S-08). */
  previousPeriod: { from: string; to: string };
  contributions: RawContributions;
  /** S-01 of the previous period. */
  previousTotal: number;
  /** null when the user owns no public repository, or the year is too old for the star history (S-18). */
  stars: RawRepositoryStars[] | null;
  /** S-27: all-time stars summed over the (at most 5) most starred owned public repositories, not
   * every repository. Absent on older fixtures. */
  topStars?: number | null;
  /** Oldest public repository we can see. Absent on fixtures recorded before it. */
  firstRepository?: RawFirstRepository | null;
  /** Public push events still listed by GitHub. Absent when not fetched. */
  pushes?: { count: number; complete: boolean } | null;
  /** Profile achievements. Absent when not fetched. */
  trophies?: RawTrophy[];
}

export interface RawFirstRepository {
  nameWithOwner: string;
  url: string;
  createdAt: string;
  language: string | null;
}

export interface RawTrophy {
  slug: string;
  name: string;
  tier: "bronze" | "silver" | "gold" | null;
  times: string | null;
}

/**
 * Expected outcomes are values, not thrown errors: an error thrown inside "use cache"
 * loses its class and, in production, its message (Next.js docs, use cache).
 */
export type WrappedResult =
  | {
      status: "ok";
      data: RawGitHubData;
      /**
       * The star history was rate limited: S-18 is missing (`stars` is null). The rest
       * of the Wrapped shows; it is cached briefly so the stars come back (architecture §5).
       */
      partial?: true;
    }
  | { status: "not-found" }
  | { status: "organization" }
  /** Server token rate limited; ISO time when requests can resume. */
  | { status: "rate-limited"; resetAt: string }
  /** Any other GitHub failure, already logged by the client. */
  | { status: "error" };

/**
 * `author.date` of the sampled commits, with the author's UTC offset (S-15). Fetched apart
 * from the rest so that the first slides do not wait for it (architecture §4).
 */
export type CommitSampleResult =
  | { status: "ok"; commitDates: string[] }
  | { status: "rate-limited"; resetAt: string }
  | { status: "error" };
