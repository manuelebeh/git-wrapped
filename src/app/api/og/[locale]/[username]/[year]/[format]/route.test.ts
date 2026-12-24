import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CARD_VERSION } from "@/components/card/card-version";
import { loadFixture } from "@/lib/github/__fixtures__";
import type { WrappedResult } from "@/lib/github/types";

// The route's answers for each case, with GitHub stubbed. The PNG itself is checked in
// src/components/card/card.test.tsx.

const { fetchWrapped, fetchCommitSample } = vi.hoisted(() => ({
  fetchWrapped: vi.fn(),
  fetchCommitSample: vi.fn(),
}));

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/github/avatar", () => ({ loadAvatar: async () => null }));
vi.mock("@/lib/github/fetch-wrapped", () => ({
  fetchWrapped,
  fetchCommitSample,
}));

const { GET } = await import("./route");

const { data, commitDates } = loadFixture("active-year");
const YEAR = data.period.from.slice(0, 4);

function get(path: string, search = `hue=violet&v=${CARD_VERSION}`) {
  const [locale, username, year, format] = path.split("/");
  return GET(new Request(`http://localhost/api/og/${path}?${search}`), {
    params: Promise.resolve({ locale, username, year, format }),
  });
}

function found(createdAt = data.createdAt): WrappedResult {
  return { status: "ok", data: { ...data, createdAt } };
}

async function expectFallback(response: Response, status: number) {
  expect(response.status).toBe(status);
  expect(response.headers.get("content-type")).toBe("image/png");
  expect(response.headers.get("cache-control")).toBe(
    "public, max-age=60, s-maxage=60",
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-05T12:00:00Z"));
  fetchWrapped.mockReset().mockResolvedValue(found());
  fetchCommitSample.mockReset().mockResolvedValue({
    status: "ok",
    commitDates,
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("share card route", () => {
  it("draws the card of a known user, cached for hours", async () => {
    const response = await get(`en/octocat/${YEAR}/link`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("cache-control")).toBe(
      "public, max-age=3600, s-maxage=3600, stale-while-revalidate=86400",
    );
    expect(fetchWrapped).toHaveBeenCalledWith("octocat", Number(YEAR));
  }, 30_000);

  it.each(["", `hue=teal&v=${CARD_VERSION}&x=1`, "hue=pink&v=1"])(
    "redirects the query string %j to the canonical one",
    async (search) => {
      const response = await get(`en/octocat/${YEAR}/link`, search);
      const hue = search.includes("teal") ? "teal" : "violet";
      expect(response.status).toBe(308);
      expect(response.headers.get("location")).toBe(
        `/api/og/en/octocat/${YEAR}/link?hue=${hue}&v=${CARD_VERSION}`,
      );
      expect(fetchWrapped).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["", `card=year&hue=violet&v=${CARD_VERSION}`],
    ["card=persona", `card=persona&hue=teal&v=${CARD_VERSION}`],
    ["card=other&hue=blue", `card=year&hue=blue&v=${CARD_VERSION}`],
  ])(
    "redirects the story query %j to the one naming its card",
    async (search, canonical) => {
      const response = await get(`en/octocat/${YEAR}/story`, search);
      expect(response.status).toBe(308);
      expect(response.headers.get("location")).toBe(
        `/api/og/en/octocat/${YEAR}/story?${canonical}`,
      );
    },
  );

  it("draws the card of the story that the query names", async () => {
    const draw = async (card: string) => {
      const response = await get(
        `en/octocat/${YEAR}/story`,
        `card=${card}&hue=ember&v=${CARD_VERSION}`,
      );
      expect(response.status, card).toBe(200);
      expect(response.headers.get("content-type")).toBe("image/png");
      return Buffer.from(await response.arrayBuffer());
    };
    const [year, highlights] = [await draw("year"), await draw("highlights")];
    expect(year.equals(highlights)).toBe(false);
  }, 60_000);

  it("still draws the card when the commit sample fails", async () => {
    fetchCommitSample.mockResolvedValue({ status: "error" });
    expect((await get(`en/octocat/${YEAR}/link`)).status).toBe(200);
  }, 30_000);

  it.each([
    `xx/octocat/${YEAR}/link`,
    `en/octocat/${YEAR}/banner`,
    `en/octocat/${YEAR}/toString`,
  ])(
    "refuses the unknown locale or format of %s with no image",
    async (path) => {
      const response = await get(path);
      expect(response.status).toBe(404);
      expect(response.headers.get("content-type")).not.toBe("image/png");
      expect(fetchWrapped).not.toHaveBeenCalled();
    },
  );

  it.each([
    ["an invalid login", `en/octo--cat/${YEAR}/link`],
    ["a future year", "en/octocat/2027/link"],
    ["a year before GitHub", "en/octocat/2007/link"],
    ["a year that is not a number", "en/octocat/abc/link"],
  ])(
    "gives the fallback card for %s, without calling GitHub",
    async (_case, path) => {
      await expectFallback(await get(path), 404);
      expect(fetchWrapped).not.toHaveBeenCalled();
    },
  );

  it("gives the fallback card for a year before the account existed", async () => {
    fetchWrapped.mockResolvedValue(found("2026-01-10T00:00:00Z"));
    await expectFallback(await get(`en/octocat/${YEAR}/link`), 404);
    expect(fetchCommitSample).not.toHaveBeenCalled();
  });

  it.each<[WrappedResult, number]>([
    [{ status: "not-found" }, 404],
    [{ status: "organization" }, 404],
    [{ status: "rate-limited", resetAt: "2026-12-05T13:00:00Z" }, 503],
    [{ status: "error" }, 503],
  ])("gives the short-lived fallback card for %j", async (result, status) => {
    fetchWrapped.mockResolvedValue(result);
    await expectFallback(await get(`en/octocat/${YEAR}/link`), status);
  });
});
