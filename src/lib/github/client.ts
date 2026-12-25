import "server-only";
import {
  GitHubApiError,
  GitHubError,
  GitHubNotFoundError,
  GitHubRateLimitError,
  GitHubUnauthorizedError,
} from "./errors";

const GITHUB_API_URL = "https://api.github.com";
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
  /** Return partial data when non-rate-limited errors are only NOT_FOUND or FORBIDDEN. */
  allowPartial?: boolean;
}

export interface RestRequest {
  /** Short name of the request, used in logs. */
  name: string;
  /** Path and query string, e.g. /repos/octocat/hello/stargazers/history?page=2 */
  path: string;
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
export function githubGraphQL<T>({
  name,
  query,
  variables = {},
  allowPartial = false,
}: GraphQLRequest): Promise<T> {
  return call(
    { api: "graphql", name },
    "/graphql",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, variables }),
    },
    (response, body) => {
      if (!body)
        throw new GitHubApiError(response.status, "Invalid GitHub response");
      if (body.errors?.length) {
        const tolerable =
          allowPartial &&
          body.data != null &&
          !isRateLimited(response, body) &&
          body.errors.every(
            (error) => error.type === "NOT_FOUND" || error.type === "FORBIDDEN",
          );
        if (!tolerable) throw graphQLError(response, body);
      }
      if (body.data == null)
        throw new GitHubApiError(response.status, "Empty GitHub response");
      return { value: body.data as T, cost: readCost(body.data) };
    },
  );
}

/**
 * GET a REST endpoint with the server token, for data the GraphQL API does not expose.
 * Same errors and logs as githubGraphQL; a 404 is a not-found error.
 */
export function githubREST<T>({ name, path }: RestRequest): Promise<T> {
  return call(
    { api: "rest", name },
    path,
    {
      method: "GET",
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    },
    (response, body) => {
      if (!body)
        throw new GitHubApiError(response.status, "Invalid GitHub response");
      return { value: body as T, cost: null };
    },
  );
}

async function call<T>(
  request: { api: "graphql" | "rest"; name: string },
  path: string,
  init: RequestInit & { headers: Record<string, string> },
  parse: (
    response: Response,
    body: ResponseBody | null,
  ) => { value: T; cost: number | null },
): Promise<T> {
  const start = performance.now();
  const log: LogEntry = {
    api: request.api,
    query: request.name,
    status: null,
    cost: null,
    remaining: null,
  };

  try {
    const token = process.env.GITHUB_TOKEN;
    if (!token) throw new GitHubUnauthorizedError("GITHUB_TOKEN is not set");

    let response: Response;
    try {
      response = await fetch(`${GITHUB_API_URL}${path}`, {
        ...init,
        headers: {
          ...init.headers,
          Authorization: `bearer ${token}`,
          "User-Agent": "git-wrapped",
        },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (cause) {
      throw new GitHubApiError(null, "GitHub request failed", [], { cause });
    }

    log.status = response.status;
    log.remaining = intHeader(response, "x-ratelimit-remaining");
    const body = await readBody(response);
    if (!response.ok) throw httpError(response, body);

    const { value, cost } = parse(response, body);
    log.cost = cost;
    writeLog(log, start);
    return value;
  } catch (error) {
    log.error = error instanceof GitHubError ? error.kind : "unexpected";
    writeLog(log, start);
    throw error;
  }
}

function httpError(response: Response, body: ResponseBody | null): GitHubError {
  if (response.status === 401) return new GitHubUnauthorizedError();
  if (response.status === 404) return new GitHubNotFoundError([]);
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
  api: "graphql" | "rest";
  query: string;
  status: number | null;
  cost: number | null;
  remaining: number | null;
  error?: string;
}

function writeLog(entry: LogEntry, start: number): void {
  const line = JSON.stringify({
    event: "github.api",
    ...entry,
    ms: Math.round(performance.now() - start),
  });
  if (entry.error) console.warn(line);
  else console.info(line);
}
