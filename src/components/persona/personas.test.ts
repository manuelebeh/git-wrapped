import { describe, expect, it } from "vitest";
import { contrast, readToken } from "@/lib/design/tokens.test-helpers";
import { loadFixture } from "@/lib/github/__fixtures__";
import { computeStats } from "@/lib/stats/compute";
import type { PersonaId } from "@/lib/stats/types";
import { PERSONA_KEYS, personaNumber } from "./personas";

const stats = computeStats(loadFixture("active-year").data, null);
const as = (id: PersonaId, value: number) =>
  personaNumber({ id, value }, stats);

describe("PERSONA_KEYS", () => {
  it("gives every persona a key that passes AAA on the ground", () => {
    for (const key of Object.values(PERSONA_KEYS)) {
      expect(
        contrast(readToken(`key-${key}`), readToken("ground")),
      ).toBeGreaterThanOrEqual(7);
    }
  });
});

describe("personaNumber", () => {
  it("shows shares as percentages", () => {
    expect(as("night-owl", 0.42)).toEqual({ kind: "percent", value: 0.42 });
    expect(as("weekend-warrior", 0.5)).toEqual({ kind: "percent", value: 0.5 });
  });

  it("names the busiest month for the sprinter", () => {
    expect(as("sprinter", 0.45)).toEqual({
      kind: "percent",
      value: 0.45,
      month: stats.rhythm.busiestMonth,
    });
  });

  it("shows the comeback as the change vs last year (S-08)", () => {
    expect(as("comeback", 4.09)).toEqual({
      kind: "percent",
      value: (stats.previousYearDelta ?? 0) / 100,
    });
    expect(
      personaNumber(
        { id: "comeback", value: 3 },
        { ...stats, previousYearDelta: null },
      ),
    ).toEqual({ kind: "percent", value: 2 });
  });

  it("shows the collaborator's pull requests and issues, not the ratio", () => {
    expect(as("collaborator", 0.8)).toEqual({
      kind: "count",
      value: stats.totals.pullRequests + stats.totals.issues,
    });
  });

  it("keeps the rule's value for counts and the guardian's ratio", () => {
    expect(as("marathoner", 42)).toEqual({ kind: "count", value: 42 });
    expect(as("guardian", 2.4)).toEqual({ kind: "ratio", value: 2.4 });
    expect(as("minimalist", 12)).toEqual({ kind: "count", value: 12 });
  });
});
