import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// The route as it answers today, down to the request sent to GitHub: only the network and
// Next's cache are stubbed.

const cacheLife = vi.hoisted(() => vi.fn());
vi.mock("next/cache", () => ({ cacheLife }));

const { GET } = await import("./route");

const TOKEN = "test-token-1234";
const fetchMock = vi.fn<typeof fetch>();
const info = vi.spyOn(console, "info").mockImplementation(() => {});
const warn = vi.spyOn(console, "warn").mockImplementation(() => {});

function get(username: string) {
  return GET(new Request(`http://localhost/api/account/${username}`), {
    params: Promise.resolve({ username }),
  });
}

function github(body: unknown, status = 200) {
  fetchMock.mockResolvedValueOnce(Response.json(body, { status }));
}

beforeEach(() => {
  vi.stubEnv("GITHUB_TOKEN", TOKEN);
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  const logs = [...info.mock.calls, ...warn.mock.calls].flat().join("\n");
  expect(logs).not.toContain(TOKEN);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  fetchMock.mockReset();
  cacheLife.mockClear();
  info.mockClear();
  warn.mockClear();
});

describe("account route", () => {
  it("gives the creation year, and nothing else about the account", async () => {
    github({ data: { user: { createdAt: "2019-03-04T05:06:07Z" } } });
    const response = await get("octocat");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ firstYear: 2019 });
    expect(response.headers.get("cache-control")).toBe(
      "public, max-age=3600, s-maxage=86400",
    );
    expect(cacheLife.mock.calls).toEqual([["days"]]);
  });

  it("reads the creation year in UTC", async () => {
    github({ data: { user: { createdAt: "2019-12-31T23:59:59Z" } } });
    expect(await (await get("octocat")).json()).toEqual({ firstYear: 2019 });
  });

  it("never offers a year before GitHub's launch", async () => {
    github({ data: { user: { createdAt: "2007-10-20T05:24:19Z" } } });
    expect(await (await get("octocat")).json()).toEqual({ firstYear: 2008 });
  });

  it("asks GitHub for the lowercased login, so one account is cached once", async () => {
    github({ data: { user: { createdAt: "2019-03-04T05:06:07Z" } } });
    await get("OctoCat");
    const body = JSON.parse(String(fetchMock.mock.calls[0][1]?.body));
    expect(body.variables).toEqual({ login: "octocat" });
  });

  it.each(["-octocat", "octo--cat", "octo cat", "a".repeat(40), "../etc"])(
    "refuses the invalid login %j without calling GitHub",
    async (username) => {
      expect((await get(username)).status).toBe(404);
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["an empty user", { data: { user: null } }],
    [
      "a NOT_FOUND error",
      { data: null, errors: [{ type: "NOT_FOUND", path: ["user"] }] },
    ],
  ])("answers 404 for a minute on %s", async (_case, body) => {
    github(body);
    const response = await get("nobody");
    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toBe(
      "public, max-age=60, s-maxage=60",
    );
    expect(cacheLife.mock.calls).toEqual([["minutes"]]);
  });

  it("answers 503, not cached by the CDN, when GitHub fails", async () => {
    github({ message: "secret-body" }, 500);
    const response = await get("octocat");
    expect(response.status).toBe(503);
    expect(response.headers.get("cache-control")).toBeNull();
    expect(await response.text()).toBe("Unavailable");
    expect(cacheLife.mock.calls).toEqual([["seconds"]]);
  });

  it("answers 503 without calling GitHub when the token is missing", async () => {
    vi.stubEnv("GITHUB_TOKEN", "");
    expect((await get("octocat")).status).toBe(503);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
