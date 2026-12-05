import type { Persona, PersonaSignals } from "@/lib/stats/types";

/**
 * Persona rules: docs/stats.md §6.
 * - no contribution → null (empty-year story)
 * - 1 to 49 contributions → minimalist
 * - otherwise every matching rule gets a score (value / threshold, capped at 3);
 *   the highest wins, ties go to the lower P number, no match → metronome
 */
export function pickPersona(_signals: PersonaSignals): Persona | null {
  throw new Error("Not implemented");
}
