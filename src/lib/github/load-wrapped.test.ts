import { beforeEach, describe, expect, it, vi } from "vitest";
import { githubGraphQL, githubREST } from "./client";
import {
  GitHubApiError,
  GitHubNotFoundError,
  GitHubRateLimitError,
} from "./errors";
import {
  countStarsInPeriod,
  loadCommitSample,
  loadWrapped,
  monthsOf,
  periodOf,
  previousPeriodOf,
  sampleCommitDates,
  starHistoryPages,
  sumTopStars,
  topRepositories,
} from "./load-wrapped";
import type { RawRepositoryContribution } from "./types";

vi.mock("./client", () => ({ githubGraphQL: vi.fn(), githubREST: vi.fn() }));
const graphQL = vi.mocked(githubGraphQL);
const rest = vi.mocked(githubREST);

const NOW = new Date("2026-12-05T12:00:00.000Z");
const PERIOD_2025 = {
  from: "2025-01-01T00:00:00Z",
  to: "2025-12-31T23:59:59Z",
};

function contribution(
  nameWithOwner: string,
  commits: number,
): RawRepositoryContribution {
  return {
    contributions: { totalCount: commits },
    repository: {
      nameWithOwner,
      url: `https://github.com/${nameWithOwner}`,
      isPrivate: false,
      primaryLanguage: null,
    },
  };
}

function wrappedResponse(
  repositories: {
    nameWithOwner: string;
    stargazerCount: number;
    createdAt: string;
  }[] = [],
) {
  return {
    user: {
      id: "U_1",
      login: "Octocat",
      name: "The Octocat",
      avatarUrl: "https://avatars.githubusercontent.com/u/1",
      createdAt: "2011-01-25T18:44:36Z",
      repositories: { nodes: repositories },
      year: {
        totalCommitContributions: 2,
        totalPullRequestContributions: 0,
        totalIssueContributions: 0,
        totalPullRequestReviewContributions: 0,
        totalRepositoryContributions: 0,
        restrictedContributionsCount: 0,
        contributionCalendar: { totalContributions: 2, weeks: [] },
        commitContributionsByRepository: [contribution("octocat/hello", 2)],
      },
      previous: { contributionCalendar: { totalContributions: 1 } },
    },
  };
}

function commit(
  oid: string,
  date: string,
  { login = "octocat", committer = "octocat@example.com" } = {},
) {
  return {
    oid,
    author: { date, user: { login } },
    committer: { email: committer },
  };
}

beforeEach(() => {
  graphQL.mockReset();
  rest.mockReset();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("<html></html>", { status: 200 })),
  );
});

describe("periodOf and previousPeriodOf", () => {
  it("covers the whole year for a past year", () => {
    expect(periodOf(2025, NOW)).toEqual(PERIOD_2025);
    expect(previousPeriodOf(PERIOD_2025)).toEqual({
      from: "2024-01-01T00:00:00Z",
      to: "2024-12-31T23:59:59Z",
    });
  });

  it("stops at now for the current year, and keeps the same dates a year earlier", () => {
    const period = periodOf(2026, NOW);
    expect(period).toEqual({
      from: "2026-01-01T00:00:00Z",
      to: "2026-12-05T12:00:00Z",
    });
    expect(previousPeriodOf(period).to).toBe("2025-12-05T12:00:00Z");
  });

  it("turns February 29 into February 28 for the previous year", () => {
    const period = periodOf(2028, new Date("2028-02-29T10:00:00Z"));
    expect(previousPeriodOf(period).to).toBe("2027-02-28T10:00:00Z");
  });
});

describe("monthsOf", () => {
  it("gives one range per month, the last one cut at the end of the period", () => {
    const months = monthsOf(periodOf(2026, new Date("2026-03-15T08:00:00Z")));
    expect(months).toEqual([
      { since: "2026-01-01T00:00:00Z", until: "2026-01-31T23:59:59Z" },
      { since: "2026-02-01T00:00:00Z", until: "2026-02-28T23:59:59Z" },
      { since: "2026-03-01T00:00:00Z", until: "2026-03-15T08:00:00Z" },
    ]);
    expect(monthsOf(PERIOD_2025)).toHaveLength(12);
  });
});

describe("topRepositories", () => {
  it("sorts by commit contributions, ties in owner/name order", () => {
    const top = topRepositories(
      [
        contribution("b/two", 5),
        contribution("a/one", 5),
        contribution("c/three", 9),
      ],
      2,
    );
    expect(top.map((entry) => entry.repository.nameWithOwner)).toEqual([
      "c/three",
      "a/one",
    ]);
  });
});

describe("sampleCommitDates", () => {
  it("keeps local times, drops GitHub-made commits, other authors and dates outside the period", () => {
    const dates = sampleCommitDates(
      "OctoCat",
      PERIOD_2025,
      [
        commit("a", "2025-03-01T23:10:00+09:00"),
        commit("b", "2025-03-02T10:00:00Z", {
          committer: "noreply@github.com",
        }),
        commit("c", "2024-12-31T23:00:00Z"),
      ],
      [
        commit("a", "2025-03-01T23:10:00+09:00"),
        commit("d", "2025-01-05T08:00:00-05:00"),
        commit("e", "2025-01-06T08:00:00Z", { login: "someone-else" }),
      ],
    );
    expect(dates).toEqual([
      "2025-01-05T08:00:00-05:00",
      "2025-03-01T23:10:00+09:00",
    ]);
  });
});

describe("sumTopStars", () => {
  it("adds the all-time stars of the top repositories read", () => {
    expect(sumTopStars([{ stargazerCount: 10 }, { stargazerCount: 5 }])).toBe(
      15,
    );
  });

  it("is null without any repository", () => {
    expect(sumTopStars([])).toBeNull();
  });
});

describe("star history", () => {
  it("counts the stars of the days inside the period", () => {
    // Sunday 2025-12-28: four days in 2025, three in 2026.
    const week = Date.UTC(2025, 11, 28) / 1000;
    expect(
      countStarsInPeriod(
        [{ week, total: 28, days: [1, 2, 3, 4, 5, 6, 7] }],
        PERIOD_2025,
      ),
    ).toBe(10);
  });

  it("reads enough 30-week pages to reach the start of the period, up to 6", () => {
    expect(starHistoryPages(periodOf(2026, NOW), NOW)).toBe(2);
    expect(starHistoryPages(PERIOD_2025, NOW)).toBe(4);
    expect(starHistoryPages(periodOf(2024, NOW), NOW)).toBe(6);
    expect(starHistoryPages(periodOf(2023, NOW), NOW)).toBeNull();
  });
});

describe("loadWrapped", () => {
  it("returns the user data and the stars of starred repositories that existed in the period", async () => {
    graphQL.mockResolvedValueOnce(
      wrappedResponse([
        {
          nameWithOwner: "octocat/hello",
          stargazerCount: 10,
          createdAt: "2020-01-01T00:00:00Z",
        },
        {
          nameWithOwner: "octocat/none",
          stargazerCount: 0,
          createdAt: "2020-01-01T00:00:00Z",
        },
        {
          nameWithOwner: "octocat/later",
          stargazerCount: 5,
          createdAt: "2026-02-01T00:00:00Z",
        },
      ]),
    );
    const week = Date.UTC(2025, 5, 1) / 1000; // Sunday 2025-06-01
    rest.mockResolvedValue([{ week, total: 3, days: [1, 0, 2, 0, 0, 0, 0] }]);

    const result = await loadWrapped("octocat", 2025, NOW);

    expect(result.status).toBe("ok");
    if (result.status !== "ok") return;
    expect(result.data).toMatchObject({
      id: "U_1",
      login: "Octocat",
      period: PERIOD_2025,
      previousTotal: 1,
    });
    expect(graphQL.mock.calls[0][0].variables).toEqual({
      login: "octocat",
      from: PERIOD_2025.from,
      to: PERIOD_2025.to,
      previousFrom: "2024-01-01T00:00:00Z",
      previousTo: "2024-12-31T23:59:59Z",
    });
    // 4 pages for octocat/hello only, each mocked page holding the same week.
    // Public events are a separate call and do not count here.
    const starCalls = rest.mock.calls.filter(
      ([request]) => request.name === "star-history",
    );
    expect(starCalls).toHaveLength(4);
    expect(starCalls[0][0].path).toBe(
      "/repos/octocat/hello/stargazers/history?per_page=30&page=1",
    );
    expect(result.data.stars).toEqual([
      { nameWithOwner: "octocat/hello", gained: 12 },
      { nameWithOwner: "octocat/none", gained: 0 },
      { nameWithOwner: "octocat/later", gained: 0 },
    ]);
  });

  it("has no stars when the user owns no public repository or the year is too old", async () => {
    graphQL.mockResolvedValueOnce(wrappedResponse([]));
    const none = await loadWrapped("octocat", 2025, NOW);
    expect(none.status === "ok" && none.data.stars).toBeNull();

    graphQL.mockResolvedValueOnce(
      wrappedResponse([
        {
          nameWithOwner: "octocat/hello",
          stargazerCount: 10,
          createdAt: "2015-01-01T00:00:00Z",
        },
      ]),
    );
    const old = await loadWrapped("octocat", 2020, NOW);
    expect(old.status === "ok" && old.data.stars).toBeNull();
    expect(
      rest.mock.calls.some(([request]) => request.name === "star-history"),
    ).toBe(false);
  });

  it("leaves the stars out when the star history fails", async () => {
    graphQL.mockResolvedValueOnce(
      wrappedResponse([
        {
          nameWithOwner: "octocat/hello",
          stargazerCount: 10,
          createdAt: "2020-01-01T00:00:00Z",
        },
      ]),
    );
    rest.mockRejectedValue(new GitHubApiError(422, "GitHub responded 422"));

    const result = await loadWrapped("octocat", 2025, NOW);
    expect(result.status === "ok" && result.data.stars).toBeNull();
  });

  it("shows the Wrapped without stars when the star history is rate limited", async () => {
    graphQL.mockResolvedValueOnce(
      wrappedResponse([
        {
          nameWithOwner: "octocat/hello",
          stargazerCount: 10,
          createdAt: "2020-01-01T00:00:00Z",
        },
      ]),
    );
    rest.mockRejectedValue(
      new GitHubRateLimitError(new Date("2026-12-05T13:00:00Z")),
    );

    const result = await loadWrapped("octocat", 2025, NOW);
    expect(result.status).toBe("ok");
    expect(result.status === "ok" && result.data.stars).toBeNull();
    expect(result.status === "ok" && result.partial).toBe(true);
  });

  it("is not partial when the star history is read", async () => {
    graphQL.mockResolvedValueOnce(wrappedResponse());
    const result = await loadWrapped("octocat", 2025, NOW);
    expect(result.status === "ok" && result.partial).toBeUndefined();
  });

  it("skips public push events for periods outside the 90-day window", async () => {
    graphQL.mockResolvedValueOnce(wrappedResponse());
    const result = await loadWrapped("octocat", 2025, NOW);
    expect(result.status === "ok" && result.data.pushes).toEqual({
      count: 0,
      complete: false,
    });
    expect(
      rest.mock.calls.some(([request]) => request.name === "public-events"),
    ).toBe(false);
  });

  it("stops paging public push events once a batch reaches period.from", async () => {
    graphQL.mockResolvedValueOnce(wrappedResponse());
    const fullPage = Array.from({ length: 100 }, (_, i) => ({
      type: "PushEvent",
      created_at: i === 99 ? "2025-12-31T23:00:00Z" : "2026-11-01T12:00:00Z",
    }));
    rest.mockResolvedValueOnce(fullPage);

    const result = await loadWrapped("octocat", 2026, NOW);
    const eventCalls = rest.mock.calls.filter(
      ([request]) => request.name === "public-events",
    );
    expect(eventCalls).toHaveLength(1);
    expect(result.status === "ok" && result.data.pushes).toEqual({
      count: 99,
      complete: true,
    });
  });

  it("settles parallel push and trophy promises before rethrowing a non-GitHub error from loadStars", async () => {
    graphQL.mockResolvedValueOnce(
      wrappedResponse([
        {
          nameWithOwner: "octocat/hello",
          stargazerCount: 10,
          createdAt: "2020-01-01T00:00:00Z",
        },
      ]),
    );
    let pushesSettled = false;
    let trophiesSettled = false;
    rest.mockImplementation(async ({ name }) => {
      if (name === "star-history") throw new TypeError("star bug");
      await new Promise((resolve) => setTimeout(resolve, 10));
      pushesSettled = true;
      return [];
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        await new Promise((resolve) => setTimeout(resolve, 10));
        trophiesSettled = true;
        return new Response("<html></html>", { status: 200 });
      }),
    );

    await expect(loadWrapped("octocat", 2026, NOW)).rejects.toThrow("star bug");
    expect(pushesSettled).toBe(true);
    expect(trophiesSettled).toBe(true);
  });

  it.each([
    ["Organization", "organization"],
    ["Bot", "not-found"],
  ])(
    "tells a %s login apart when the user is not found",
    async (typename, status) => {
      graphQL
        .mockRejectedValueOnce(new GitHubNotFoundError(["user"]))
        .mockResolvedValueOnce({ repositoryOwner: { __typename: typename } });
      await expect(loadWrapped("someone", 2025, NOW)).resolves.toEqual({
        status,
      });
      expect(graphQL.mock.calls[1][0].name).toBe("owner-type");
    },
  );

  it("returns not-found when no owner has this login", async () => {
    graphQL
      .mockRejectedValueOnce(new GitHubNotFoundError(["user"]))
      .mockRejectedValueOnce(new GitHubNotFoundError(["repositoryOwner"]));
    await expect(loadWrapped("nobody", 2025, NOW)).resolves.toEqual({
      status: "not-found",
    });
  });

  it("returns rate limits and GitHub errors as statuses", async () => {
    graphQL.mockRejectedValueOnce(
      new GitHubRateLimitError(new Date("2026-12-05T13:00:00Z")),
    );
    await expect(loadWrapped("octocat", 2025, NOW)).resolves.toEqual({
      status: "rate-limited",
      resetAt: "2026-12-05T13:00:00.000Z",
    });

    graphQL.mockRejectedValueOnce(
      new GitHubApiError(502, "GitHub responded 502"),
    );
    await expect(loadWrapped("octocat", 2025, NOW)).resolves.toEqual({
      status: "error",
    });
  });

  it("throws anything that is not a GitHub error", async () => {
    graphQL.mockRejectedValueOnce(new TypeError("bug"));
    await expect(loadWrapped("octocat", 2025, NOW)).rejects.toThrow(TypeError);
  });
});

describe("loadCommitSample", () => {
  it("merges pull request and repository commits", async () => {
    graphQL.mockImplementation(async ({ name }) =>
      name === "pull-request-commits"
        ? {
            user: {
              contributionsCollection: {
                pullRequestContributions: {
                  nodes: [
                    {
                      pullRequest: {
                        commits: {
                          nodes: [
                            {
                              commit: commit("p", "2025-05-01T22:00:00+02:00"),
                            },
                          ],
                        },
                      },
                    },
                    { pullRequest: null },
                  ],
                },
              },
            },
          }
        : {
            r0: {
              defaultBranchRef: {
                target: {
                  m0: { nodes: [commit("r", "2025-01-10T07:00:00-08:00")] },
                },
              },
            },
            r1: null,
          },
    );

    const result = await loadCommitSample("octocat", "U_1", PERIOD_2025, [
      "octocat/a",
      "octocat/b",
    ]);

    expect(result).toEqual({
      status: "ok",
      commitDates: ["2025-01-10T07:00:00-08:00", "2025-05-01T22:00:00+02:00"],
    });
    const repositoryQuery = graphQL.mock.calls.find(
      ([request]) => request.name === "repository-commits",
    );
    expect(repositoryQuery?.[0].allowPartial).toBe(true);
    expect(repositoryQuery?.[0].variables).toMatchObject({
      author: "U_1",
      owner0: "octocat",
      name0: "a",
      owner1: "octocat",
      name1: "b",
      since0: "2025-01-01T00:00:00Z",
      until11: "2025-12-31T23:59:59Z",
    });
  });

  it("keeps pull request commits when repository commits fail, and vice versa", async () => {
    graphQL.mockImplementation(async ({ name }) => {
      if (name === "repository-commits") {
        throw new GitHubNotFoundError(["r0"]);
      }
      return {
        user: {
          contributionsCollection: {
            pullRequestContributions: {
              nodes: [
                {
                  pullRequest: {
                    commits: {
                      nodes: [
                        { commit: commit("p", "2025-05-01T22:00:00+02:00") },
                      ],
                    },
                  },
                },
              ],
            },
          },
        },
      };
    });
    await expect(
      loadCommitSample("octocat", "U_1", PERIOD_2025, ["octocat/a"]),
    ).resolves.toEqual({
      status: "ok",
      commitDates: ["2025-05-01T22:00:00+02:00"],
    });

    graphQL.mockImplementation(async ({ name }) => {
      if (name === "pull-request-commits") {
        throw new GitHubApiError(502, "GitHub responded 502");
      }
      return {
        r0: {
          defaultBranchRef: {
            target: {
              m0: { nodes: [commit("r", "2025-01-10T07:00:00-08:00")] },
            },
          },
        },
      };
    });
    await expect(
      loadCommitSample("octocat", "U_1", PERIOD_2025, ["octocat/a"]),
    ).resolves.toEqual({
      status: "ok",
      commitDates: ["2025-01-10T07:00:00-08:00"],
    });
  });

  it("prefers rate-limited when both commit sample queries fail", async () => {
    graphQL.mockImplementation(async ({ name }) => {
      if (name === "pull-request-commits") {
        throw new GitHubApiError(502, "GitHub responded 502");
      }
      throw new GitHubRateLimitError(new Date("2026-12-05T13:00:00Z"));
    });
    await expect(
      loadCommitSample("octocat", "U_1", PERIOD_2025, ["octocat/a"]),
    ).resolves.toEqual({
      status: "rate-limited",
      resetAt: "2026-12-05T13:00:00.000Z",
    });
  });

  it("rethrows unexpected errors from either commit sample query", async () => {
    graphQL.mockImplementation(async ({ name }) => {
      if (name === "repository-commits") throw new TypeError("bug");
      return { user: null };
    });
    await expect(
      loadCommitSample("octocat", "U_1", PERIOD_2025, ["octocat/a"]),
    ).rejects.toThrow(TypeError);
  });

  it("skips the repository query without repositories, and maps errors", async () => {
    graphQL.mockResolvedValueOnce({ user: null });
    await expect(
      loadCommitSample("octocat", "U_1", PERIOD_2025, []),
    ).resolves.toEqual({
      status: "ok",
      commitDates: [],
    });
    expect(graphQL).toHaveBeenCalledOnce();

    graphQL.mockRejectedValue(
      new GitHubRateLimitError(new Date("2026-12-05T13:00:00Z")),
    );
    await expect(
      loadCommitSample("octocat", "U_1", PERIOD_2025, ["octocat/a"]),
    ).resolves.toEqual({
      status: "rate-limited",
      resetAt: "2026-12-05T13:00:00.000Z",
    });
  });
});
