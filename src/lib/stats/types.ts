// Everything the story needs, computed once on the server.
// Plain serializable data: it is passed to client components as-is.

export type WrappedMode = "public" | "connected";

export interface WrappedStats {
  username: string;
  name: string | null;
  avatarUrl: string;
  year: number;
  mode: WrappedMode;

  totals: {
    contributions: number;
    commits: number;
    pullRequests: number;
    issues: number;
    reviews: number;
    newRepositories: number;
    /** Private contributions, as an aggregate count only. */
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

  persona: PersonaId;
}

export type PersonaId =
  | "night-owl"
  | "early-bird"
  | "marathoner"
  | "weekend-warrior"
  | "guardian"
  | "polyglot"
  | "builder"
  | "metronome";
