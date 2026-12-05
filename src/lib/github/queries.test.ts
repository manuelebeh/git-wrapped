import { describe, expect, it } from "vitest";
import {
  OWNER_TYPE_QUERY,
  PULL_REQUEST_COMMITS_QUERY,
  repositoryCommitsQuery,
  repositoryRef,
  WRAPPED_QUERY,
} from "./queries";

const repositoryCommits = repositoryCommitsQuery({
  repositories: [
    repositoryRef("octocat/hello"),
    repositoryRef("octo-org/world"),
  ],
  months: [
    { since: "2025-01-01T00:00:00Z", until: "2025-01-31T23:59:59Z" },
    { since: "2025-02-01T00:00:00Z", until: "2025-02-28T23:59:59Z" },
  ],
  authorId: "U_1",
});

const queries = [
  WRAPPED_QUERY,
  OWNER_TYPE_QUERY,
  PULL_REQUEST_COMMITS_QUERY,
  repositoryCommits.query,
];

describe("queries", () => {
  it("never select authoredDate or committedDate, which would turn author.date into UTC", () => {
    for (const query of queries) {
      expect(query).not.toMatch(/authoredDate|committedDate/);
    }
  });

  it("select the cost of every query for the logs", () => {
    for (const query of queries) expect(query).toContain("rateLimit { cost }");
  });

  it("pass repository names as variables, never inside the query text", () => {
    expect(repositoryCommits.query).not.toContain("octocat");
    expect(repositoryCommits.query).not.toContain("hello");
    expect(repositoryCommits.variables).toEqual({
      author: "U_1",
      since0: "2025-01-01T00:00:00Z",
      until0: "2025-01-31T23:59:59Z",
      since1: "2025-02-01T00:00:00Z",
      until1: "2025-02-28T23:59:59Z",
      owner0: "octocat",
      name0: "hello",
      owner1: "octo-org",
      name1: "world",
    });
  });

  it("alias one field per repository and one history per month", () => {
    expect(repositoryCommits.query.match(/\br\d+: repository\(/g)).toHaveLength(
      2,
    );
    expect(repositoryCommits.query.match(/\bm\d+: history\(/g)).toHaveLength(4);
  });
});
