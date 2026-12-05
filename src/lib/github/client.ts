import "server-only";
import {
  GitHubApiError,
  GitHubError,
  GitHubNotFoundError,
  GitHubRateLimitError,
  GitHubUnauthorizedError,
} from "./errors";

const GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";
/** GitHub stops a query after 10 s; we give up a little later. */
const TIMEOUT_MS = 15_000;
/** Wait advised by GitHub when a secondary rate limit gives no reset time. */
const DEFAULT_RATE_LIMIT_WAIT_MS = 60_000;

export interface GraphQLRequest {
  /** Short name of the query, used in logs. */
  name: string;
  /** Select `rateLimit { cost }` at the root to have the cost logged. */
  query: string;
  variables?: Record<string, unknown>;
}

interface GraphQLErrorEntry {
  type?: string;
  message?: string;
  path?: (string | number)[];
  extensions?: { code?: string };
}

interface ResponseBody {
  data?: unknown;
  errors?: GraphQLErrorEntry[];
  /** REST-style error body, sent with 401 and 403 responses. */
  message?: string;
}

/**
 * POST a query to the GitHub GraphQL API with the server token (GITHUB_TOKEN): public data only.
 * Throws a typed error (./errors.ts). Logs the query name, status, cost and remaining points,
 * never the token, the variables or a response body.
 */
export async function githubGraphQL<T>({
  name,
  query,
  variables = {},
}: GraphQLRequest): Promise<T> {
  const start = performance.now();
  const log: LogEntry = {
    query: name,
    status: null,
    cost: null,
    remaining: null,
  };

  try {
    const token = process.env.GITHUB_TOKEN;
    if (!token) throw new GitHubUnauthorizedError("GITHUB_TOKEN is not set");

    let response: Response;
    try {
      response = await fetch(GITHUB_GRAPHQL_URL, {
        method: "POST",
        headers: {
          Authorization: `bearer ${token}`,
          "Content-Type": "application/json",
          "User-Agent": "dev-wrapped",
        },
        body: JSON.stringify({ query, variables }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (cause) {
      throw new GitHubApiError(null, "GitHub request failed", [], { cause });
    }

    log.status = response.status;
    log.remaining = intHeader(response, "x-ratelimit-remaining");
    const body = await readBody(response);

    if (!response.ok) throw httpError(response, body);
    if (!body)
      throw new GitHubApiError(response.status, "Invalid GitHub response");
    if (body.errors?.length) throw graphQLError(response, body);
    if (body.data == null)
      throw new GitHubApiError(response.status, "Empty GitHub response");

    log.cost = readCost(body.data);
    writeLog(log, start);
    return body.data as T;
  } catch (error) {
    log.error = error instanceof GitHubError ? error.kind : "unexpected";
    writeLog(log, start);
    throw error;
  }
}

function httpError(response: Response, body: ResponseBody | null): GitHubError {
  if (response.status === 401) return new GitHubUnauthorizedError();
  if (
    (response.status === 403 || response.status === 429) &&
    isRateLimited(response, body)
  ) {
    return new GitHubRateLimitError(resetTime(response));
  }
  return new GitHubApiError(
    response.status,
    `GitHub responded ${response.status}`,
  );
}

function graphQLError(response: Response, body: ResponseBody): GitHubError {
  const errors = body.errors ?? [];
  if (isRateLimited(response, body))
    return new GitHubRateLimitError(resetTime(response));
  if (errors.every((error) => error.type === "NOT_FOUND")) {
    return new GitHubNotFoundError(
      errors.map((error) => (error.path ?? []).join(".")),
    );
  }
  const types = errors.map(
    (error) => error.type ?? error.extensions?.code ?? "unknown",
  );
  return new GitHubApiError(response.status, "GitHub GraphQL error", types);
}

function isRateLimited(response: Response, body: ResponseBody | null): boolean {
  if (intHeader(response, "x-ratelimit-remaining") === 0) return true;
  if (response.headers.has("retry-after")) return true;
  const errors = body?.errors ?? [];
  if (errors.some((error) => error.type === "RATE_LIMITED")) return true;
  const messages = [body?.message, ...errors.map((error) => error.message)];
  return messages.some(
    (message) => message !== undefined && /rate limit/i.test(message),
  );
}

/** retry-after (seconds) first, then x-ratelimit-reset when no point is left, else one minute. */
function resetTime(response: Response): Date {
  const retryAfter = intHeader(response, "retry-after");
  if (retryAfter !== null) return new Date(Date.now() + retryAfter * 1000);
  const reset = intHeader(response, "x-ratelimit-reset");
  if (intHeader(response, "x-ratelimit-remaining") === 0 && reset !== null) {
    return new Date(reset * 1000);
  }
  return new Date(Date.now() + DEFAULT_RATE_LIMIT_WAIT_MS);
}

function readCost(data: unknown): number | null {
  if (typeof data !== "object" || data === null || !("rateLimit" in data))
    return null;
  const { rateLimit } = data as { rateLimit: { cost?: unknown } | null };
  return typeof rateLimit?.cost === "number" ? rateLimit.cost : null;
}

async function readBody(response: Response): Promise<ResponseBody | null> {
  try {
    const body: unknown = await response.json();
    return typeof body === "object" && body !== null
      ? (body as ResponseBody)
      : null;
  } catch {
    return null;
  }
}

function intHeader(response: Response, name: string): number | null {
  const value = response.headers.get(name);
  if (value === null || !/^\d+$/.test(value.trim())) return null;
  return Number(value);
}

interface LogEntry {
  query: string;
  status: number | null;
  cost: number | null;
  remaining: number | null;
  error?: string;
}

function writeLog(entry: LogEntry, start: number): void {
  const line = JSON.stringify({
    event: "github.graphql",
    ...entry,
    ms: Math.round(performance.now() - start),
  });
  if (entry.error) console.warn(line);
  else console.info(line);
}
