import type { createFormatter } from "next-intl";
import type { Key } from "@/lib/design/chapters";
import type { Persona, PersonaId, WrappedStats } from "@/lib/stats/types";

// What the persona slide and the share card show for each persona (US-12, US-13).

/** Each persona's own key colour (docs/design.md §2). */
export const PERSONA_KEYS: Record<PersonaId, Key> = {
  "night-owl": "lilac",
  "early-bird": "amber",
  marathoner: "cyan",
  "weekend-warrior": "coral",
  guardian: "green",
  polyglot: "pink",
  builder: "coral",
  metronome: "cyan",
  sprinter: "pink",
  comeback: "green",
  collaborator: "lilac",
  explorer: "amber",
  minimalist: "lilac",
};

/** The number in the persona's line, with how to format it. */
export type PersonaNumber =
  | { kind: "percent"; value: number; month?: number }
  | { kind: "count"; value: number }
  | { kind: "ratio"; value: number };

/**
 * The user's own number for the persona's line (docs/stats.md §6). Mostly the rule's
 * value; the comeback shows the change vs last year (S-08) and the collaborator the
 * pull requests and issues, which read better than their ratios.
 */
export function personaNumber(
  persona: Persona,
  stats: WrappedStats,
): PersonaNumber {
  switch (persona.id) {
    case "night-owl":
    case "early-bird":
    case "weekend-warrior":
      return { kind: "percent", value: persona.value };
    case "sprinter":
      return {
        kind: "percent",
        value: persona.value,
        month: stats.rhythm.busiestMonth ?? undefined,
      };
    case "comeback":
      return {
        kind: "percent",
        value:
          stats.previousYearDelta !== null
            ? stats.previousYearDelta / 100
            : persona.value - 1,
      };
    case "guardian":
      return { kind: "ratio", value: persona.value };
    case "collaborator":
      return {
        kind: "count",
        value: stats.totals.pullRequests + stats.totals.issues,
      };
    default:
      return { kind: "count", value: persona.value };
  }
}

/** The values the persona's message takes (`Slides.persona.lines.*`), for the user's locale. */
export function personaLineValues(
  persona: Persona,
  stats: WrappedStats,
  format: Pick<ReturnType<typeof createFormatter>, "number" | "dateTime">,
) {
  const number = personaNumber(persona, stats);
  return {
    value:
      number.kind === "percent"
        ? format.number(number.value, { style: "percent" })
        : format.number(number.value, { maximumFractionDigits: 1 }),
    count: number.value,
    month:
      number.kind === "percent" && number.month !== undefined
        ? format.dateTime(new Date(Date.UTC(stats.year, number.month, 1)), {
            month: "long",
            timeZone: "UTC",
          })
        : "",
    previous: stats.year - 1,
    progress: stats.inProgress ? "yes" : "no",
  };
}
