import { expect, it, vi } from "vitest";

const { cacheLife, githubREST } = vi.hoisted(() => ({
  cacheLife: vi.fn(),
  githubREST: vi.fn(),
}));

vi.mock("next/cache", () => ({ cacheLife }));
vi.mock("./client", () => ({ githubREST }));

const { repoStats } = await import("./repo-stats");

it("retries within minutes when only the contributors call failed", async () => {
  githubREST
    .mockResolvedValueOnce({ private: false, stargazers_count: 42 })
    .mockRejectedValueOnce(new Error("down"));
  // The stars still show; the landing hides the contributors at 0.
  expect(await repoStats()).toEqual({ stars: 42, contributors: 0 });
  expect(cacheLife.mock.calls).toEqual([["minutes"]]);
});
