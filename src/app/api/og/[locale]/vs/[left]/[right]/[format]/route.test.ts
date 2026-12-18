import { beforeEach, describe, expect, it, vi } from "vitest";
import { VS_CARD_VERSION } from "@/components/card/card-version";
import { loadFixture } from "@/lib/github/__fixtures__";
import type { WrappedResult } from "@/lib/github/types";

// The route's answers for each case, with GitHub stubbed: canonical URL, fallback card and its
// status, and the real card. The PNG itself is checked in card.test.tsx.

const results = new Map<string, WrappedResult>();

vi.mock("next/server", () => ({ connection: async () => {} }));
vi.mock("@/lib/github/avatar", () => ({ loadAvatar: async () => null }));
vi.mock("@/lib/github/fetch-wrapped", () => ({
  fetchWrapped: async (login: string) =>
    results.get(login.toLowerCase()) ?? { status: "not-found" },
}));

const { GET } = await import("./route");

const ok = (login: string): WrappedResult => {
  const { data } = loadFixture("active-year");
  return { status: "ok", data: { ...data, login } };
};

function get(path: string, search = `hue=blue&v=${VS_CARD_VERSION}`) {
  const [locale, left, right, format] = path.split("/");
  return GET(
    new Request(
      `http://localhost/api/og/${locale}/vs/${left}/${right}/${format}?${search}`,
    ),
    { params: Promise.resolve({ locale, left, right, format }) },
  );
}

describe("vs card route", () => {
  beforeEach(() => {
    results.clear();
    results.set("alice", ok("alice"));
    results.set("bob", ok("bob"));
  });

  it("draws the card of two known users, cached for hours", async () => {
    const response = await get("en/alice/bob/wide");
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("cache-control")).toContain("s-maxage=3600");
  }, 30_000);

  it("refuses an unknown locale or format", async () => {
    expect((await get("xx/alice/bob/wide")).status).toBe(404);
    expect((await get("en/alice/bob/banner")).status).toBe(404);
  });

  it("redirects any other query string to the canonical one", async () => {
    const junk = await get(
      "en/alice/bob/wide",
      `hue=teal&v=${VS_CARD_VERSION}&x=1`,
    );
    expect(junk.status).toBe(308);
    expect(junk.headers.get("location")).toBe(
      `/api/og/en/vs/alice/bob/wide?hue=teal&v=${VS_CARD_VERSION}`,
    );
    const unknownHue = await get("en/alice/bob/wide", "hue=pink");
    expect(unknownHue.headers.get("location")).toContain("?hue=blue&v=");
  });

  it("gives the short-lived fallback card when the pair cannot be shown", async () => {
    const same = await get("en/alice/Alice/wide");
    expect(same.status).toBe(404);
    expect(same.headers.get("cache-control")).toContain("max-age=60");

    expect((await get("en/alice/nobody/square")).status).toBe(404);

    results.set("bob", { status: "organization" });
    expect((await get("en/alice/bob/square")).status).toBe(404);

    results.set("bob", {
      status: "rate-limited",
      resetAt: new Date().toISOString(),
    });
    expect((await get("en/alice/bob/story")).status).toBe(503);
  }, 30_000);
});
