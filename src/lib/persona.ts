import type { Persona, PersonaId, PersonaSignals } from "@/lib/stats/types";

// Persona rules: docs/stats.md §6. Pure function: no fetch, no clock.

/** Below this many contributions the persona is the minimalist (P-13). */
export const MINIMALIST_BELOW = 50;

/**
 * Thresholds and extra conditions of the rules, keyed by P-id (docs/stats.md §6, calibrated).
 * Shares are 0 to 1. P-08 (metronome) has no threshold: it is the default.
 */
export const PERSONA_THRESHOLDS = {
  /** P-01 night owl: share of the S-15 commits at 22:00–03:59. */
  "P-01": 0.3,
  /** P-02 early bird: share of the S-15 commits at 05:00–08:59. */
  "P-02": 0.1,
  /** P-03 marathoner: longest streak (S-10), in days. */
  "P-03": 30,
  /** P-04 weekend warrior: weekend share (S-14). */
  "P-04": 0.35,
  /** P-05 guardian: reviews per pull request strictly above `above`, with at least `minReviews` reviews. */
  "P-05": { above: 1, minReviews: 20 },
  /** P-06 polyglot: languages with at least 3% share. */
  "P-06": 3,
  /** P-07 builder: repositories created (S-06). */
  "P-07": 10,
  /** P-09 sprinter: share of S-01 in the busiest month, over a period of at least `minPeriodDays` days. */
  "P-09": { share: 0.4, minPeriodDays: 90 },
  /** P-10 comeback: S-01(Y) / S-01(Y−1), with S-01(Y−1) of at least `minPrevious`. */
  "P-10": { ratio: 2, minPrevious: 50 },
  /** P-11 collaborator: (PRs + issues) per commit, with at least `minPullRequestsAndIssues` of them. */
  "P-11": { ratio: 0.5, minPullRequestsAndIssues: 30 },
  /** P-12 explorer: repositories with a commit, the top one holding less than `maxTopShare`. */
  "P-12": { repositories: 15, maxTopShare: 0.3 },
} as const;

const T = PERSONA_THRESHOLDS;

/** Cap of the score (value / threshold): how far beyond the threshold the user is. */
const MAX_SCORE = 3;

interface Rule {
  id: PersonaId;
  /** The rule's value (shown on the slide); null skips the rule. */
  value: (s: PersonaSignals) => number | null;
  /** Value at which the rule matches. */
  threshold: number;
  /** The rule matches above the threshold only, not at it. */
  strict?: boolean;
  /** Other conditions. */
  when?: (s: PersonaSignals) => boolean;
}

/** P-01 to P-12 except P-08, in P-number order: on equal scores the first wins. */
const RULES: Rule[] = [
  { id: "night-owl", value: (s) => s.nightShare, threshold: T["P-01"] },
  { id: "early-bird", value: (s) => s.morningShare, threshold: T["P-02"] },
  {
    id: "marathoner",
    value: (s) => s.longestStreakDays,
    threshold: T["P-03"],
  },
  { id: "weekend-warrior", value: (s) => s.weekendShare, threshold: T["P-04"] },
  {
    id: "guardian",
    value: (s) => s.reviews / Math.max(s.pullRequests, 1),
    threshold: T["P-05"].above,
    strict: true,
    when: (s) => s.reviews >= T["P-05"].minReviews,
  },
  {
    id: "polyglot",
    value: (s) => s.languagesOver3Percent,
    threshold: T["P-06"],
  },
  { id: "builder", value: (s) => s.newRepositories, threshold: T["P-07"] },
  {
    id: "sprinter",
    value: (s) => s.busiestMonthShare,
    threshold: T["P-09"].share,
    when: (s) => s.periodDays >= T["P-09"].minPeriodDays,
  },
  {
    id: "comeback",
    value: (s) =>
      s.previousContributions > 0
        ? s.contributions / s.previousContributions
        : null,
    threshold: T["P-10"].ratio,
    when: (s) => s.previousContributions >= T["P-10"].minPrevious,
  },
  {
    id: "collaborator",
    value: (s) => (s.pullRequests + s.issues) / Math.max(s.commits, 1),
    threshold: T["P-11"].ratio,
    when: (s) =>
      s.pullRequests + s.issues >= T["P-11"].minPullRequestsAndIssues,
  },
  {
    id: "explorer",
    value: (s) => s.repositoriesWithCommits,
    threshold: T["P-12"].repositories,
    when: (s) => s.topRepositoryShare < T["P-12"].maxTopShare,
  },
];

/**
 * Persona rules: docs/stats.md §6.
 * - no contribution → null (empty-year story)
 * - 1 to 49 contributions → minimalist
 * - otherwise every matching rule gets a score (value / threshold, capped at 3);
 *   the highest wins, ties go to the lower P number, no match → metronome
 */
export function pickPersona(signals: PersonaSignals): Persona | null {
  if (signals.contributions <= 0) return null;
  if (signals.contributions < MINIMALIST_BELOW) {
    return { id: "minimalist", value: signals.contributions };
  }

  let best: { persona: Persona; score: number } | null = null;
  for (const rule of RULES) {
    const value = rule.value(signals);
    if (value === null) continue;
    const reached = rule.strict
      ? value > rule.threshold
      : value >= rule.threshold;
    if (!reached || (rule.when && !rule.when(signals))) continue;
    const score = Math.min(value / rule.threshold, MAX_SCORE);
    // Strict ">" keeps the lower P number on equal scores.
    if (best === null || score > best.score) {
      best = { persona: { id: rule.id, value }, score };
    }
  }
  return best?.persona ?? { id: "metronome", value: signals.activeDays };
}
