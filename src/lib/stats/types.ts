// Everything the story needs, computed once on the server.
// Plain serializable data: it is passed to client components as-is.

export interface WrappedStats {
  username: string;
  name: string | null;
  avatarUrl: string;
  year: number;

  totals: {
    contributions: number;
    commits: number;
    pullRequests: number;
    issues: number;
    reviews: number;
    newRepositories: number;
    /** Private contributions shown on the profile, already included in `contributions` (S-07). */
    restricted: number;
  };
  /** Year-over-year change of total contributions, in % (null if no data for previous year). */
  previousYearDelta: number | null;

  rhythm: {
    /** One entry per day of the year. */
    calendar: { date: string; count: number }[];
    longestStreak: { days: number; start: string; end: string } | null;
    daysOff: number;
    busiestMonth: number; // 0-11
    busiestWeekday: number; // 0 = Sunday
    /** Commits per hour (0-23) in the author's local time; null if not enough data (docs/stats.md S-15). */
    hours: number[] | null;
    weekendShare: number; // 0-1
  };

  languages: { name: string; color: string | null; share: number }[];
  topRepositories: {
    nameWithOwner: string;
    url: string;
    commits: number;
    primaryLanguage: string | null;
    starsGained: number | null;
  }[];

  /** null when the year has no contribution (empty-year story). */
  persona: Persona | null;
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
