import type { RawGitHubData } from "@/lib/github/types";
import type { WrappedStats } from "./types";

/** Pure function: raw GitHub data → stats for the story. */
export function computeStats(
  _raw: RawGitHubData,
  _opts: { year: number; now: Date },
): WrappedStats {
  throw new Error("Not implemented");
}
