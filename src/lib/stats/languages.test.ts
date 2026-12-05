import { describe, expect, it } from "vitest";
import { loadFixture } from "@/lib/github/__fixtures__";
import type {
  RawGitHubData,
  RawRepositoryContribution,
} from "@/lib/github/types";
import {
  computeLanguages,
  computeStarsGained,
  computeTopRepositories,
  languageShares,
} from "./languages";

function repo(
  nameWithOwner: string,
  commits: number,
  language: string | null,
): RawRepositoryContribution {
  return {
    contributions: { totalCount: commits },
    repository: {
      nameWithOwner,
      url: `https://github.com/${nameWithOwner}`,
      isPrivate: false,
      primaryLanguage: language ? { name: language, color: "#123456" } : null,
    },
  };
}

function withRepos(...repos: RawRepositoryContribution[]): RawGitHubData {
  const { data } = loadFixture("empty-year");
  return {
    ...data,
    contributions: {
      ...data.contributions,
      commitContributionsByRepository: repos,
    },
  };
}

describe("languageShares / computeLanguages (S-16)", () => {
  it("leaves repositories without a primary language out of both sides", () => {
    const raw = withRepos(repo("a/a", 30, "Go"), repo("a/b", 70, null));
    expect(languageShares(raw)).toEqual([
      { name: "Go", color: "#123456", share: 1 },
    ]);
  });

  it("adds up the repositories of one language", () => {
    const raw = withRepos(
      repo("a/a", 10, "Go"),
      repo("a/b", 10, "Go"),
      repo("a/c", 20, "Rust"),
    );
    expect(languageShares(raw).map((l) => [l.name, l.share])).toEqual([
      ["Go", 0.5],
      ["Rust", 0.5],
    ]);
  });

  it("breaks share ties by name ascending", () => {
    const raw = withRepos(
      repo("a/a", 10, "Zig"),
      repo("a/b", 10, "C"),
      repo("a/c", 10, "Go"),
    );
    expect(languageShares(raw).map((l) => l.name)).toEqual(["C", "Go", "Zig"]);
  });

  it("groups the languages after the top 5 as Other", () => {
    const raw = withRepos(
      repo("a/1", 40, "L1"),
      repo("a/2", 30, "L2"),
      repo("a/3", 10, "L3"),
      repo("a/4", 8, "L4"),
      repo("a/5", 6, "L5"),
      repo("a/6", 4, "L6"),
      repo("a/7", 2, "L7"),
    );
    const { top, otherShare } = computeLanguages(raw);
    expect(top.map((l) => l.name)).toEqual(["L1", "L2", "L3", "L4", "L5"]);
    expect(otherShare).toBeCloseTo(0.06);
    expect(top.reduce((s, l) => s + l.share, 0) + otherShare).toBeCloseTo(1);
  });

  it("has no Other with 5 languages or fewer", () => {
    const raw = withRepos(repo("a/a", 1, "Go"), repo("a/b", 3, "C"));
    const { top, otherShare } = computeLanguages(raw);
    expect(top.map((l) => l.name)).toEqual(["C", "Go"]);
    expect(otherShare).toBe(0);
  });

  it("returns nothing without any language", () => {
    expect(computeLanguages(withRepos(repo("a/a", 5, null)))).toEqual({
      top: [],
      otherShare: 0,
    });
    expect(computeLanguages(withRepos())).toEqual({ top: [], otherShare: 0 });
  });

  it("has shares that sum to 1 on the active-year fixture", () => {
    const raw = loadFixture("active-year").data;
    const { top, otherShare } = computeLanguages(raw);
    expect(top.length).toBeLessThanOrEqual(5);
    expect(top.reduce((s, l) => s + l.share, 0) + otherShare).toBeCloseTo(1);
    for (let i = 1; i < top.length; i++) {
      expect(top[i - 1].share).toBeGreaterThanOrEqual(top[i].share);
    }
  });

  it("is empty on the empty-year fixture", () => {
    expect(computeLanguages(loadFixture("empty-year").data)).toEqual({
      top: [],
      otherShare: 0,
    });
  });
});

describe("computeTopRepositories (S-17)", () => {
  it("keeps the 5 repositories with the most commits", () => {
    const raw = withRepos(
      repo("a/1", 1, null),
      repo("a/2", 7, "Go"),
      repo("a/3", 5, null),
      repo("a/4", 9, null),
      repo("a/5", 3, null),
      repo("a/6", 2, null),
    );
    const top = computeTopRepositories(raw);
    expect(top.map((r) => r.nameWithOwner)).toEqual([
      "a/4",
      "a/2",
      "a/3",
      "a/5",
      "a/6",
    ]);
    expect(top[1]).toEqual({
      nameWithOwner: "a/2",
      url: "https://github.com/a/2",
      commits: 7,
      primaryLanguage: "Go",
    });
    expect(top[0].primaryLanguage).toBeNull();
  });

  it("breaks ties by owner/name ascending", () => {
    const raw = withRepos(
      repo("b/x", 4, null),
      repo("a/z", 4, null),
      repo("a/b", 4, null),
    );
    expect(computeTopRepositories(raw).map((r) => r.nameWithOwner)).toEqual([
      "a/b",
      "a/z",
      "b/x",
    ]);
  });

  it("works on the fixtures", () => {
    const top = computeTopRepositories(loadFixture("active-year").data);
    expect(top.length).toBeLessThanOrEqual(5);
    for (let i = 1; i < top.length; i++) {
      expect(top[i - 1].commits).toBeGreaterThanOrEqual(top[i].commits);
    }
    expect(computeTopRepositories(loadFixture("empty-year").data)).toEqual([]);
  });
});

describe("computeStarsGained (S-18)", () => {
  const base = loadFixture("empty-year").data;

  it("sums the stars gained", () => {
    const raw = {
      ...base,
      stars: [
        { nameWithOwner: "a/a", gained: 4 },
        { nameWithOwner: "a/b", gained: 6 },
      ],
    };
    expect(computeStarsGained(raw)).toBe(10);
  });

  it("returns 0, not null, when nothing was gained", () => {
    const raw = {
      ...base,
      stars: [
        { nameWithOwner: "a/a", gained: 0 },
        { nameWithOwner: "a/b", gained: 0 },
      ],
    };
    expect(computeStarsGained(raw)).toBe(0);
  });

  it("returns null when the star history is not available", () => {
    expect(computeStarsGained({ ...base, stars: null })).toBeNull();
  });
});
