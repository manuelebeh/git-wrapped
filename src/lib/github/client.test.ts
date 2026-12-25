import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { githubGraphQL, githubREST } from "./client";
import {
  GitHubApiError,
  GitHubNotFoundError,
  GitHubRateLimitError,
  GitHubUnauthorizedError,
} from "./errors";

const TOKEN = "test-token-1234";
const NOW = new Date("2026-12-05T12:00:00Z");
const fetchMock = vi.fn<typeof fetch>();
const info = vi.spyOn(console, "info").mockImplementation(() => {});
const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

function respond(
  body: unknown,
  {
    status = 200,
    headers = {},
  }: { status?: number; headers?: Record<string, string> } = {},
) {
  fetchMock.mockResolvedValueOnce(
    new Response(typeof body === "string" ? body : JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json", ...headers },
    }),
  );
}

function request() {
  return githubGraphQL<{ user: { login: string } }>({
    name: "wrapped",
    query: "query($login: String!) { user(login: $login) { login } }",
    variables: { login: "secret-login" },
  });
}

function logs(): string {
  return [...info.mock.calls, ...warn.mock.calls].flat().join("\n");
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  vi.stubEnv("GITHUB_TOKEN", TOKEN);
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  // No log may ever contain the token, the variables or a response body.
  expect(logs()).not.toContain(TOKEN);
  expect(logs()).not.toContain("secret-login");
  expect(logs()).not.toContain("secret-body");
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  info.mockClear();
  warn.mockClear();
});

describe("githubGraphQL", () => {
  it("posts the query with the server token and returns the data", async () => {
    respond(
      { data: { user: { login: "secret-login" }, rateLimit: { cost: 1 } } },
      { headers: { "x-ratelimit-remaining": "4973" } },
    );

    await expect(request()).resolves.toEqual({
      user: { login: "secret-login" },
      rateLimit: { cost: 1 },
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.github.com/graphql");
    expect(init?.method).toBe("POST");
    expect(new Headers(init?.headers).get("authorization")).toBe(
      `bearer ${TOKEN}`,
    );
    expect(JSON.parse(String(init?.body))).toEqual({
      query: expect.stringContaining("user(login: $login)"),
      variables: { login: "secret-login" },
    });
  });

  it("logs the query name, status, cost and remaining points only", async () => {
    respond(
      { data: { user: { login: "secret-login" }, rateLimit: { cost: 1 } } },
      { headers: { "x-ratelimit-remaining": "4973" } },
    );
    await request();

    expect(info).toHaveBeenCalledOnce();
    expect(JSON.parse(String(info.mock.calls[0][0]))).toEqual({
      event: "github.api",
      api: "graphql",
      query: "wrapped",
      status: 200,
      cost: 1,
      remaining: 4973,
      ms: expect.any(Number),
    });
  });

  it("fails as unauthorized without calling GitHub when the token is missing", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");
    await expect(request()).rejects.toThrow(GitHubUnauthorizedError);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("maps a 401 to an unauthorized error", async () => {
    respond({ message: "Bad credentials secret-body" }, { status: 401 });
    await expect(request()).rejects.toThrow(GitHubUnauthorizedError);
    expect(JSON.parse(String(warn.mock.calls[0][0]))).toMatchObject({
      query: "wrapped",
      status: 401,
      error: "unauthorized",
    });
  });

  it("maps a NOT_FOUND error to a not-found error with its paths", async () => {
    respond({
      data: { user: null },
      errors: [
        {
          type: "NOT_FOUND",
          path: ["user"],
          message:
            "Could not resolve to a User with the login of 'secret-login'.",
        },
      ],
    });

    const error = await request().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GitHubNotFoundError);
    expect((error as GitHubNotFoundError).paths).toEqual(["user"]);
    expect((error as Error).message).not.toContain("secret-login");
  });

  it("maps the primary rate limit (200, remaining 0) with the reset time", async () => {
    respond(
      {
        errors: [{ type: "RATE_LIMITED", message: "API rate limit exceeded" }],
      },
      {
        headers: {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": "1796513054",
        },
      },
    );

    const error = await request().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GitHubRateLimitError);
    expect((error as GitHubRateLimitError).resetAt).toEqual(
      new Date(1796513054 * 1000),
    );
  });

  it("maps a secondary rate limit (403, retry-after) with the wait time", async () => {
    respond(
      { message: "You have exceeded a secondary rate limit" },
      {
        status: 403,
        headers: { "retry-after": "30", "x-ratelimit-remaining": "4000" },
      },
    );

    const error = await request().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GitHubRateLimitError);
    expect((error as GitHubRateLimitError).resetAt).toEqual(
      new Date(NOW.getTime() + 30_000),
    );
  });

  it("waits one minute on a secondary rate limit without reset headers", async () => {
    respond({
      errors: [{ message: "You have exceeded a secondary rate limit." }],
    });

    const error = await request().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GitHubRateLimitError);
    expect((error as GitHubRateLimitError).resetAt).toEqual(
      new Date(NOW.getTime() + 60_000),
    );
  });

  it("maps a 403 that is not a rate limit to an API error", async () => {
    respond({ message: "Forbidden secret-body" }, { status: 403 });

    const error = await request().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GitHubApiError);
    expect((error as GitHubApiError).status).toBe(403);
  });

  it("maps other GraphQL errors to an API error with their types", async () => {
    respond({
      errors: [
        {
          extensions: { code: "undefinedField" },
          message: "Field 'secret-body' doesn't exist",
        },
      ],
    });

    const error = await request().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GitHubApiError);
    expect((error as GitHubApiError).types).toEqual(["undefinedField"]);
  });

  it("maps a server error to an API error with its status", async () => {
    respond("secret-body", { status: 502 });

    const error = await request().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GitHubApiError);
    expect((error as GitHubApiError).status).toBe(502);
  });

  it("maps a network failure or a timeout to an API error without status", async () => {
    fetchMock.mockRejectedValueOnce(
      new DOMException("The operation timed out.", "TimeoutError"),
    );

    const error = await request().catch((e: unknown) => e);
    expect(error).toBeInstanceOf(GitHubApiError);
    expect((error as GitHubApiError).status).toBeNull();
    expect(JSON.parse(String(warn.mock.calls[0][0]))).toMatchObject({
      status: null,
      error: "api",
    });
  });

  it("maps an invalid or empty body to an API error", async () => {
    respond("<html>secret-body</html>");
    await expect(request()).rejects.toThrow(GitHubApiError);

    respond({ data: null });
    await expect(request()).rejects.toThrow(GitHubApiError);
  });

  it("returns partial data for NOT_FOUND or FORBIDDEN errors when allowPartial is true", async () => {
    respond({
      data: { r0: { ok: true }, r1: null, r2: null, rateLimit: { cost: 1 } },
      errors: [
        { type: "NOT_FOUND", path: ["r1"], message: "Could not resolve r1" },
        { type: "FORBIDDEN", path: ["r2"], message: "Forbidden secret-body" },
      ],
    });

    await expect(
      githubGraphQL<{
        r0: { ok: boolean };
        r1: null;
        r2: null;
        rateLimit: { cost: number };
      }>({
        name: "repository-commits",
        query: "query { r0 { ok } }",
        allowPartial: true,
      }),
    ).resolves.toEqual({
      r0: { ok: true },
      r1: null,
      r2: null,
      rateLimit: { cost: 1 },
    });
  });

  it("still throws for rate limits, other errors, or null data when allowPartial is true", async () => {
    respond(
      {
        data: { r0: { ok: true } },
        errors: [{ type: "RATE_LIMITED", message: "API rate limit exceeded" }],
      },
      { headers: { "x-ratelimit-remaining": "0" } },
    );
    await expect(
      githubGraphQL({
        name: "repository-commits",
        query: "query { r0 { ok } }",
        allowPartial: true,
      }),
    ).rejects.toThrow(GitHubRateLimitError);

    respond({
      data: { r0: { ok: true } },
      errors: [
        { type: "NOT_FOUND", path: ["r1"] },
        { type: "INTERNAL", message: "secret-body" },
      ],
    });
    await expect(
      githubGraphQL({
        name: "repository-commits",
        query: "query { r0 { ok } }",
        allowPartial: true,
      }),
    ).rejects.toThrow(GitHubApiError);

    respond({
      data: null,
      errors: [{ type: "NOT_FOUND", path: ["r0"] }],
    });
    await expect(
      githubGraphQL({
        name: "repository-commits",
        query: "query { r0 { ok } }",
        allowPartial: true,
      }),
    ).rejects.toThrow(GitHubNotFoundError);
  });
});

describe("githubREST", () => {
  const history = () =>
    githubREST<{ week: number }[]>({
      name: "star-history",
      path: "/repos/octocat/hello/stargazers/history?per_page=30&page=1",
    });

  it("gets the path with the server token and logs it as a REST call", async () => {
    respond([{ week: 1 }], { headers: { "x-ratelimit-remaining": "4999" } });

    await expect(history()).resolves.toEqual([{ week: 1 }]);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(
      "https://api.github.com/repos/octocat/hello/stargazers/history?per_page=30&page=1",
    );
    expect(init?.method).toBe("GET");
    expect(new Headers(init?.headers).get("authorization")).toBe(
      `bearer ${TOKEN}`,
    );
    expect(JSON.parse(String(info.mock.calls[0][0]))).toMatchObject({
      api: "rest",
      query: "star-history",
      status: 200,
      cost: null,
      remaining: 4999,
    });
  });

  it("maps a 404 to a not-found error and a primary rate limit to a rate limit error", async () => {
    respond({ message: "Not Found" }, { status: 404 });
    await expect(history()).rejects.toThrow(GitHubNotFoundError);

    respond(
      { message: "API rate limit exceeded" },
      {
        status: 403,
        headers: {
          "x-ratelimit-remaining": "0",
          "x-ratelimit-reset": "1796513054",
        },
      },
    );
    await expect(history()).rejects.toThrow(GitHubRateLimitError);
  });
});
