// Records anonymized GitHub responses as test fixtures for src/lib/stats.
// Skipped unless RECORD_FIXTURES=1; see `pnpm fixtures:record` in CONTRIBUTING.md.
//
//   GITHUB_TOKEN=… FIXTURE_LOGIN=octocat \
//   FIXTURE_YEARS=active-year:2025,current-year:2026,quiet-year:2022,empty-year:2020 \
//   pnpm fixtures:record
//
// Only use your own account, or one whose owner agreed. Logins, names, avatars and
// repository names are replaced; counts, dates, languages and stars are kept.

import { mkdirSync, writeFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import type { WrappedFixture } from "@/lib/github/__fixtures__";
import {
  loadCommitSample,
  loadWrapped,
  topRepositories,
} from "@/lib/github/load-wrapped";
import { HOURS_REPOSITORIES } from "@/lib/github/queries";
import type { RawGitHubData } from "@/lib/github/types";

const OUTPUT = new URL("../src/lib/github/__fixtures__/", import.meta.url);
const FIXTURE_LOGIN = "fixture-user";
const FIXTURE_CREATED_AT = "2015-06-01T00:00:00Z";

it.runIf(process.env.RECORD_FIXTURES === "1")(
  "records anonymized fixtures",
  { timeout: 120_000 },
  async () => {
    const login = process.env.FIXTURE_LOGIN;
    const cases = (process.env.FIXTURE_YEARS ?? "").split(",").filter(Boolean);
    expect(login, "FIXTURE_LOGIN").toBeTruthy();
    expect(cases.length, "FIXTURE_YEARS").toBeGreaterThan(0);

    const logged = vi.spyOn(console, "info");
    mkdirSync(OUTPUT, { recursive: true });

    for (const entry of cases) {
      const [file, year] = entry.split(":");
      logged.mockClear();
      const result = await loadWrapped(String(login), Number(year), new Date());
      expect(result.status, entry).toBe("ok");
      if (result.status !== "ok") continue;
      const { data } = result;
      const sample = await loadCommitSample(
        data.login,
        data.id,
        data.period,
        topRepositories(
          data.contributions.commitContributionsByRepository,
          HOURS_REPOSITORIES,
        ).map((repository) => repository.repository.nameWithOwner),
      );
      expect(sample.status, `${entry} commit sample`).toBe("ok");
      if (sample.status !== "ok") continue;

      const calls = logged.mock.calls.map(([line]) => JSON.parse(String(line)));
      const cost = calls.reduce((sum, call) => sum + (call.cost ?? 0), 0);
      const rest = calls.filter((call) => call.api === "rest").length;
      process.stdout.write(
        `${file} (${year}): ${cost} GraphQL points, ${rest} REST requests\n`,
      );

      const fixture: WrappedFixture = {
        data: anonymize(data),
        commitDates: sample.commitDates,
      };
      writeFileSync(
        new URL(`${file}.json`, OUTPUT),
        `${JSON.stringify(fixture, null, 2)}\n`,
      );
    }
  },
);

function anonymize(data: RawGitHubData): RawGitHubData {
  const owners = new Map<string, string>([
    [data.login.toLowerCase(), FIXTURE_LOGIN],
  ]);
  const repositories = new Map<string, string>();
  const rename = (nameWithOwner: string): string => {
    const key = nameWithOwner.toLowerCase();
    const known = repositories.get(key);
    if (known) return known;
    const owner = key.split("/")[0];
    if (!owners.has(owner)) owners.set(owner, `owner-${owners.size}`);
    const renamed = `${owners.get(owner)}/repo-${repositories.size + 1}`;
    repositories.set(key, renamed);
    return renamed;
  };

  return {
    ...data,
    id: "U_fixture",
    login: FIXTURE_LOGIN,
    name: "Fixture User",
    avatarUrl: "https://avatars.githubusercontent.com/u/0",
    createdAt: FIXTURE_CREATED_AT,
    contributions: {
      ...data.contributions,
      commitContributionsByRepository:
        data.contributions.commitContributionsByRepository.map((entry) => {
          const nameWithOwner = rename(entry.repository.nameWithOwner);
          return {
            ...entry,
            repository: {
              ...entry.repository,
              nameWithOwner,
              url: `https://github.com/${nameWithOwner}`,
            },
          };
        }),
    },
    stars:
      data.stars?.map((entry) => ({
        ...entry,
        nameWithOwner: rename(entry.nameWithOwner),
      })) ?? null,
  };
}
