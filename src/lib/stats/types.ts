// Everything the story needs, computed once on the server.
// Plain serializable data: it is passed to client components as-is.

export interface WrappedStats {
  username: string;
  name: string | null;
  avatarUrl: string;
  year: number;
  /** The year is the current one: numbers are "so far" (stats §1). */
  inProgress: boolean;

  /** S-01 to S-07 (stats §3). */
  totals: Totals;
  /** S-08: change of S-01 versus the same dates of Y−1, in %; null when S-01(Y−1) is 0. */
  previousYearDelta: number | null;

  /** S-09 to S-15 (stats §4). */
  rhythm: Rhythm;

  /** S-16 (stats §5). */
  languages: Languages;
  /** S-17: the 5 repositories with the most commit contributions. */
  topRepositories: TopRepository[];
  /** S-18: stars received in the period; null when not available. */
  starsGained: number | null;
  /** S-27: all-time stars of the user's top 5 public repositories (not a grand total); null when
   * not available. */
  topStars: number | null;

  /** null when the year has no contribution (empty-year story). */
  persona: Persona | null;

  /** Hours, project kinds, first repository, pushes and trophies (stats §8). */
  portrait: Portrait;
}

export interface Totals {
  contributions: number; // S-01
  commits: number; // S-02
  pullRequests: number; // S-03
  issues: number; // S-04
  reviews: number; // S-05
  newRepositories: number; // S-06
  /** Private contributions shown on the profile, already included in `contributions` (S-07). */
  restricted: number;
}

export interface Rhythm {
  /** S-09: every day of the period, in date order. */
  calendar: { date: string; count: number }[];
  /** S-10: dates are YYYY-MM-DD, inclusive; null when S-01 is 0. */
  longestStreak: { days: number; start: string; end: string } | null;
  /** S-11. */
  daysOff: number;
  /** S-12: 0 = January … 11 = December; null when S-01 is 0. */
  busiestMonth: number | null;
  /** S-13: 0 = Sunday … 6 = Saturday (like Date.getUTCDay); ties go Monday first; null when S-01 is 0. */
  busiestWeekday: number | null;
  /** S-14: 0 to 1; null when S-01 is 0. */
  weekendShare: number | null;
  /** S-15: commits per hour 0–23 in the author's local time; null below 30 commits or without sample. */
  hours: number[] | null;
}

export interface Language {
  name: string;
  color: string | null;
  /** 0 to 1. */
  share: number;
}

export interface Languages {
  /** At most 5, highest share first. */
  top: Language[];
  /** Share of the languages after the top 5, 0 to 1 ("Other"). */
  otherShare: number;
}

export interface TopRepository {
  nameWithOwner: string;
  url: string;
  commits: number;
  primaryLanguage: string | null;
}

export type PersonaId =
  | "night-owl" // P-01
  | "early-bird" // P-02
  | "marathoner" // P-03
  | "weekend-warrior" // P-04
  | "guardian" // P-05
  | "polyglot" // P-06
  | "builder" // P-07
  | "metronome" // P-08
  | "sprinter" // P-09
  | "comeback" // P-10
  | "collaborator" // P-11
  | "explorer" // P-12
  | "minimalist"; // P-13

export interface Persona {
  id: PersonaId;
  /** The user's number that explains the persona, shown on the slide (docs/stats.md §6). */
  value: number;
}

/** Inputs of the persona rules (docs/stats.md §6), computed with the other stats. Shares are 0 to 1. */
export interface PersonaSignals {
  contributions: number; // S-01
  previousContributions: number; // S-01(Y−1), same dates
  periodDays: number;
  activeDays: number;
  commits: number; // S-02
  pullRequests: number; // S-03
  issues: number; // S-04
  reviews: number; // S-05
  newRepositories: number; // S-06
  longestStreakDays: number; // S-10, 0 when none
  weekendShare: number; // S-14
  busiestMonthShare: number; // S-12 contributions / S-01
  /** null when S-15 is null. */
  nightShare: number | null;
  /** null when S-15 is null. */
  morningShare: number | null;
  languagesOver3Percent: number; // S-16, before the top 5 cut
  repositoriesWithCommits: number;
  topRepositoryShare: number;
}

/** How a repository is grouped on the kinds slide (stats §8). */
export type ProjectKind =
  | "interface"
  | "mobile"
  | "systems"
  | "lab"
  | "games"
  | "chain"
  | "words"
  | "other";

/** The joke on the time slide. `google` wins over `bachelor` when both could apply. */
export type TimeTone = "google" | "bachelor" | "quiet" | "steady";

export interface PortraitProject {
  nameWithOwner: string;
  url: string;
  commits: number;
  primaryLanguage: string | null;
  /** Share of the commit contributions that have a repository, 0 to 1. */
  share: number;
}

export interface PortraitKind {
  id: ProjectKind;
  repositories: number;
  commits: number;
}

export interface UncommonProject {
  nameWithOwner: string;
  language: string | null;
}

export interface FirstRepository {
  nameWithOwner: string;
  url: string;
  /** ISO 8601. */
  createdAt: string;
  language: string | null;
}

export interface PushWindow {
  count: number;
  /** True when the events GitHub returned cover the whole period. */
  complete: boolean;
}

export type TrophyTier = "bronze" | "silver" | "gold";

export interface Trophy {
  slug: string;
  name: string;
  tier: TrophyTier | null;
  /** GitHub's repeat marker, e.g. "x2", or null. */
  times: string | null;
}

export interface Portrait {
  /** Estimated hours at the keyboard (stats §8). */
  estimatedHours: number;
  timeTone: TimeTone;
  /** Repository with the most commit contributions. */
  longestProject: PortraitProject | null;
  kinds: PortraitKind[];
  /** Up to two repositories in a rare language or with a rare name. */
  uncommon: UncommonProject[];
  firstRepository: FirstRepository | null;
  /** Public pushes GitHub still lists. Null when the events API failed. */
  pushes: PushWindow | null;
  trophies: Trophy[];
}
