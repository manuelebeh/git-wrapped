// Anonymized GitHub responses for the stats tests, recorded with `pnpm fixtures:record`
// (scripts/record-fixtures.test.ts). Only for tests.

import { readFileSync } from "node:fs";
import type { RawGitHubData } from "../types";

/** What fetchWrapped and fetchCommitSample return for one Wrapped. */
export interface WrappedFixture {
  data: RawGitHubData;
  commitDates: string[];
}

export type FixtureName =
  | "active-year"
  | "current-year"
  | "quiet-year"
  | "empty-year";

export function loadFixture(name: FixtureName): WrappedFixture {
  return JSON.parse(
    readFileSync(new URL(`${name}.json`, import.meta.url), "utf8"),
  );
}
