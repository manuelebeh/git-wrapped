// GraphQL queries of a Wrapped (docs/stats.md §2). Every query selects `rateLimit { cost }`
// so that its cost is logged. Never select `authoredDate` or `committedDate` next to
// `author { date }`: GitHub then returns `author.date` in UTC (stats §2).

/** Owned public repositories read for S-18 (most stars first), and repositories sampled for S-15. */
export const STARS_REPOSITORIES = 5;
export const HOURS_REPOSITORIES = 10;
/** Commits sampled per repository and per month (S-15). */
export const HOURS_COMMITS_PER_MONTH = 25;
/** Pull requests of the period, and commits per pull request, sampled for S-15. */
export const HOURS_PULL_REQUESTS = 100;
export const HOURS_COMMITS_PER_PULL_REQUEST = 100;
/** Committer of the commits GitHub creates (squash and merge on the web, web edits). */
export const GITHUB_COMMITTER_EMAIL = "noreply@github.com";

const COMMIT_FIELDS = "oid author { date user { login } } committer { email }";

/** Profile, year Y, total of Y−1 and the most starred owned repositories: 1 point. */
export const WRAPPED_QUERY = `
query Wrapped($login: String!, $from: DateTime!, $to: DateTime!, $previousFrom: DateTime!, $previousTo: DateTime!) {
  user(login: $login) {
    id
    login
    name
    avatarUrl
    createdAt
    repositories(
      first: ${STARS_REPOSITORIES}
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: STARGAZERS, direction: DESC }
    ) {
      nodes {
        nameWithOwner
        stargazerCount
        createdAt
      }
    }
    origin: repositories(
      first: 1
      ownerAffiliations: OWNER
      isFork: false
      privacy: PUBLIC
      orderBy: { field: CREATED_AT, direction: ASC }
    ) {
      nodes {
        nameWithOwner
        url
        createdAt
        primaryLanguage { name }
      }
    }
    year: contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalPullRequestReviewContributions
      totalRepositoryContributions
      restrictedContributionsCount
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
      commitContributionsByRepository(maxRepositories: 100) {
        contributions { totalCount }
        repository {
          nameWithOwner
          url
          isPrivate
          primaryLanguage { name color }
        }
      }
    }
    previous: contributionsCollection(from: $previousFrom, to: $previousTo) {
      contributionCalendar { totalContributions }
    }
  }
  rateLimit { cost }
}`;

/** Tells an organization from an unknown login (docs/stats.md OQ-06). */
export const OWNER_TYPE_QUERY = `
query OwnerType($login: String!) {
  repositoryOwner(login: $login) { __typename }
  rateLimit { cost }
}`;

export interface RepositoryRef {
  owner: string;
  name: string;
}

export interface TimeRange {
  /** ISO 8601, UTC. */
  since: string;
  until: string;
}

export interface BuiltQuery {
  query: string;
  variables: Record<string, unknown>;
}

/** Splits "owner/name". */
export function repositoryRef(nameWithOwner: string): RepositoryRef {
  const [owner, name] = nameWithOwner.split("/");
  return { owner, name };
}

/**
 * S-15, part 1: commits of the user's pull requests opened in the period. They keep the
 * author's local time even when GitHub squashes the pull request. Needs only the login,
 * so it runs next to WRAPPED_QUERY.
 */
export const PULL_REQUEST_COMMITS_QUERY = `
query PullRequestCommits($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      pullRequestContributions(first: ${HOURS_PULL_REQUESTS}, orderBy: { direction: DESC }) {
        nodes {
          pullRequest {
            commits(first: ${HOURS_COMMITS_PER_PULL_REQUEST}) { nodes { commit { ${COMMIT_FIELDS} } } }
          }
        }
      }
    }
  }
  rateLimit { cost }
}`;

/**
 * S-15, part 2: commits authored by the user on the default branch of each repository, at most
 * HOURS_COMMITS_PER_MONTH per month. Aliases: r{i} for repositories, m{j} for months.
 */
export function repositoryCommitsQuery({
  repositories,
  months,
  authorId,
}: {
  repositories: RepositoryRef[];
  months: TimeRange[];
  authorId: string;
}): BuiltQuery {
  const variables: Record<string, unknown> = { author: authorId };
  const declarations = ["$author: ID!"];
  months.forEach((month, j) => {
    declarations.push(`$since${j}: GitTimestamp!`, `$until${j}: GitTimestamp!`);
    variables[`since${j}`] = month.since;
    variables[`until${j}`] = month.until;
  });
  const histories = months
    .map(
      (_month, j) =>
        `m${j}: history(author: { id: $author }, since: $since${j}, until: $until${j}, first: ${HOURS_COMMITS_PER_MONTH}) { nodes { ${COMMIT_FIELDS} } }`,
    )
    .join("\n          ");
  const fields = repositories.map((repository, i) => {
    declarations.push(`$owner${i}: String!`, `$name${i}: String!`);
    variables[`owner${i}`] = repository.owner;
    variables[`name${i}`] = repository.name;
    return `
  r${i}: repository(owner: $owner${i}, name: $name${i}) {
    defaultBranchRef {
      target {
        ... on Commit {
          ${histories}
        }
      }
    }
  }`;
  });
  return {
    query: `query RepositoryCommits(${declarations.join(", ")}) {${fields.join("")}
  rateLimit { cost }
}`,
    variables,
  };
}
