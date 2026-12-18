import type { CommitSampleResult, RawGitHubData } from "@/lib/github/types";
import { pickPersona } from "@/lib/persona";
import {
  computeLanguages,
  computeStarsGained,
  computeTopRepositories,
} from "./languages";
import { isInProgress, periodYear } from "./period";
import { computePortrait } from "./portrait";
import { computeRhythm } from "./rhythm";
import { personaSignals } from "./signals";
import { computeTotals, previousYearDelta } from "./totals";
import type { WrappedStats } from "./types";

/**
 * Pure function: raw GitHub data → stats for the story.
 * `commitDates` is the S-15 sample, null when it could not be fetched.
 */
export function computeStats(
  raw: RawGitHubData,
  commitDates: string[] | null,
): WrappedStats {
  return {
    username: raw.login,
    name: raw.name,
    avatarUrl: raw.avatarUrl,
    year: periodYear(raw),
    inProgress: isInProgress(raw),
    totals: computeTotals(raw),
    previousYearDelta: previousYearDelta(raw),
    rhythm: computeRhythm(raw, commitDates),
    languages: computeLanguages(raw),
    topRepositories: computeTopRepositories(raw),
    starsGained: computeStarsGained(raw),
    starsTotal: raw.starsTotal ?? null,
    persona: pickPersona(personaSignals(raw, commitDates)),
    portrait: computePortrait(raw),
  };
}

/**
 * The stats once the commit sample (S-15) has arrived: the hours and the persona use it.
 * A failed sample (rate limited or error) gives the same stats as without it.
 */
export function computeStatsWithSample(
  raw: RawGitHubData,
  sample: CommitSampleResult,
): WrappedStats {
  return computeStats(raw, sample.status === "ok" ? sample.commitDates : null);
}
