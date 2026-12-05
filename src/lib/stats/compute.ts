import type { RawGitHubData } from "@/lib/github/types";
import type { WrappedStats } from "./types";

/**
 * Pure function: raw GitHub data → stats for the story.
 * `commitDates` is the S-15 sample, null when it could not be fetched.
 */
export function computeStats(
  _raw: RawGitHubData,
  _commitDates: string[] | null,
): WrappedStats {
  throw new Error("Not implemented");
}
