import type { PersonaId, WrappedStats } from "@/lib/stats/types";

/**
 * Rules are checked in order; the first match wins.
 * night-owl > 35% commits 22h-4h · early-bird > 30% commits 5h-9h
 * marathoner streak ≥ 30 · weekend-warrior > 35% weekend
 * guardian reviews > PRs · polyglot ≥ 6 languages
 * builder ≥ 10 new repos · metronome (default)
 */
export function pickPersona(_stats: Omit<WrappedStats, "persona">): PersonaId {
  throw new Error("Not implemented");
}
