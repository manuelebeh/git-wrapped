// Typed errors of the GitHub client. Messages never contain user input,
// a token or a GitHub response body: they can be logged as they are.

export type GitHubErrorKind =
  | "not-found"
  | "rate-limited"
  | "unauthorized"
  | "api";

export abstract class GitHubError extends Error {
  abstract readonly kind: GitHubErrorKind;
}

/** A node of the query does not exist: unknown login, organization, bot (docs/stats.md OQ-06). */
export class GitHubNotFoundError extends GitHubError {
  readonly kind = "not-found";
  override name = "GitHubNotFoundError";

  /** Paths of the missing nodes in the query, e.g. ["user"]. */
  constructor(readonly paths: string[]) {
    super("GitHub resource not found");
  }
}

/** Primary or secondary rate limit of the server token. */
export class GitHubRateLimitError extends GitHubError {
  readonly kind = "rate-limited";
  override name = "GitHubRateLimitError";

  /** When a new request can be made. */
  constructor(readonly resetAt: Date) {
    super("GitHub rate limit exceeded");
  }
}

/** The server token is missing, invalid, expired or revoked. */
export class GitHubUnauthorizedError extends GitHubError {
  readonly kind = "unauthorized";
  override name = "GitHubUnauthorizedError";

  constructor(message = "GitHub rejected the server token") {
    super(message);
  }
}

/** Any other failure: network, timeout, HTTP error, invalid response, GraphQL error. */
export class GitHubApiError extends GitHubError {
  readonly kind = "api";
  override name = "GitHubApiError";

  constructor(
    /** HTTP status, null when no response was received. */
    readonly status: number | null,
    message: string,
    /** GraphQL error types or codes, e.g. ["undefinedField"]. */
    readonly types: string[] = [],
    options?: { cause?: unknown },
  ) {
    super(message, options);
  }
}
