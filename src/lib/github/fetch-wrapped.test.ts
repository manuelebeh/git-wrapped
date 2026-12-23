import { beforeEach, describe, expect, it, vi } from "vitest";
import { loadFixture } from "./__fixtures__";
import type { CommitSampleResult, WrappedResult } from "./types";

// How long each outcome is cached (docs/architecture.md §5). A failure kept for hours would
// hide a user's Wrapped long after GitHub is back.

const { cacheLife, loadWrapped, loadCommitSample } = vi.hoisted(() => ({
  cacheLife: vi.fn(),
  loadWrapped: vi.fn(),
  loadCommitSample: vi.fn(),
}));

vi.mock("next/cache", () => ({ cacheLife }));
vi.mock("./load-wrapped", async (original) => ({
  ...(await original<typeof import("./load-wrapped")>()),
  loadWrapped,
  loadCommitSample,
}));

const { fetchCommitSample, fetchWrapped } = await import("./fetch-wrapped");
const { data, commitDates } = loadFixture("active-year");
const resetAt = "2026-12-05T13:00:00Z";

beforeEach(() => {
  cacheLife.mockReset();
  loadWrapped.mockReset();
  loadCommitSample.mockReset();
});

describe("fetchWrapped", () => {
  it.each<[string, WrappedResult, string]>([
    ["a found user", { status: "ok", data }, "hours"],
    [
      "a missing star history",
      { status: "ok", data, partial: true },
      "minutes",
    ],
    ["an unknown login", { status: "not-found" }, "minutes"],
    ["an organization", { status: "organization" }, "minutes"],
    ["a rate limit", { status: "rate-limited", resetAt }, "seconds"],
    ["a GitHub error", { status: "error" }, "seconds"],
  ])("caches %s as documented", async (_case, result, life) => {
    loadWrapped.mockResolvedValue(result);
    expect(await fetchWrapped("octocat", 2025)).toBe(result);
    expect(cacheLife.mock.calls).toEqual([[life]]);
  });

  it("uses the lowercased login, so one user is cached once", async () => {
    loadWrapped.mockResolvedValue({ status: "not-found" });
    await fetchWrapped("OctoCat", 2025);
    expect(loadWrapped).toHaveBeenCalledWith("octocat", 2025, expect.any(Date));
  });
});

describe("fetchCommitSample", () => {
  it.each<[string, CommitSampleResult, string]>([
    ["a sample", { status: "ok", commitDates }, "hours"],
    ["a failure", { status: "error" }, "seconds"],
  ])("caches %s as documented", async (_case, result, life) => {
    loadCommitSample.mockResolvedValue(result);
    expect(await fetchCommitSample(data)).toBe(result);
    expect(cacheLife.mock.calls).toEqual([[life]]);
  });
});
