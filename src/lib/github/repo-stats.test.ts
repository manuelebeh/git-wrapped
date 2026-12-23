import { beforeEach, describe, expect, it, vi } from "vitest";

// The landing's star count: what shows, and how long each outcome is cached (#114).

const { cacheLife, githubREST } = vi.hoisted(() => ({
  cacheLife: vi.fn(),
  githubREST: vi.fn(),
}));

vi.mock("next/cache", () => ({ cacheLife }));
vi.mock("./client", () => ({ githubREST }));

const { repoStats } = await import("./repo-stats");

const repo = { private: false, stargazers_count: 42 };

beforeEach(() => {
  cacheLife.mockReset();
  githubREST.mockReset();
});

describe("repoStats", () => {
  it("counts the stars, and the contributors who are neither creators nor bots", async () => {
    githubREST.mockResolvedValueOnce(repo).mockResolvedValueOnce([
      { login: "manuelebeh", type: "User" },
      { login: "dependabot[bot]", type: "Bot" },
      { login: "someone", type: "User" },
    ]);
    expect(await repoStats()).toEqual({ stars: 42, contributors: 1 });
    expect(cacheLife.mock.calls).toEqual([["hours"]]);
  });

  it("shows nothing of a private repository", async () => {
    githubREST.mockResolvedValueOnce({ ...repo, private: true });
    expect(await repoStats()).toBeNull();
    expect(githubREST).toHaveBeenCalledTimes(1);
    expect(cacheLife.mock.calls).toEqual([["hours"]]);
  });

  it("keeps a failure for minutes, not hours", async () => {
    githubREST.mockRejectedValueOnce(new Error("down"));
    expect(await repoStats()).toBeNull();
    expect(cacheLife.mock.calls).toEqual([["minutes"]]);
  });

  // Current behaviour, not a goal: a failed contributors call is cached for hours as zero.
  it("keeps the stars for hours with zero contributors when that call fails", async () => {
    githubREST
      .mockResolvedValueOnce(repo)
      .mockRejectedValueOnce(new Error("down"));
    expect(await repoStats()).toEqual({ stars: 42, contributors: 0 });
    expect(cacheLife.mock.calls).toEqual([["hours"]]);
  });
});
