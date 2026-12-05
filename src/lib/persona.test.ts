import { describe, expect, it } from "vitest";
import { pickPersona } from "./persona";
import type { PersonaSignals } from "./stats/types";

/** Signals of an active account that matches no rule; each test overrides what it needs. */
function signals(overrides: Partial<PersonaSignals> = {}): PersonaSignals {
  return {
    contributions: 500,
    previousContributions: 500,
    periodDays: 365,
    activeDays: 120,
    commits: 400,
    pullRequests: 40,
    issues: 5,
    reviews: 10,
    newRepositories: 2,
    longestStreakDays: 5,
    weekendShare: 0.1,
    busiestMonthShare: 0.12,
    nightShare: 0.1,
    morningShare: 0.05,
    languagesOver3Percent: 2,
    repositoriesWithCommits: 5,
    topRepositoryShare: 0.6,
    ...overrides,
  };
}

describe("pickPersona", () => {
  it("returns null without any contribution", () => {
    expect(pickPersona(signals({ contributions: 0 }))).toBeNull();
  });

  it("returns the minimalist from 1 to 49 contributions, whatever the rules say", () => {
    expect(pickPersona(signals({ contributions: 1 }))).toEqual({
      id: "minimalist",
      value: 1,
    });
    expect(
      pickPersona(signals({ contributions: 49, longestStreakDays: 40 })),
    ).toEqual({ id: "minimalist", value: 49 });
    expect(pickPersona(signals({ contributions: 50 }))?.id).toBe("metronome");
  });

  it("returns the metronome with the active days when no rule matches", () => {
    expect(pickPersona(signals({ activeDays: 87 }))).toEqual({
      id: "metronome",
      value: 87,
    });
  });

  it("P-01 night owl: night share of 30% or more", () => {
    expect(pickPersona(signals({ nightShare: 0.3 }))).toEqual({
      id: "night-owl",
      value: 0.3,
    });
    expect(pickPersona(signals({ nightShare: 0.29 }))?.id).toBe("metronome");
  });

  it("P-02 early bird: morning share of 10% or more", () => {
    expect(pickPersona(signals({ morningShare: 0.1 }))).toEqual({
      id: "early-bird",
      value: 0.1,
    });
    expect(pickPersona(signals({ morningShare: 0.09 }))?.id).toBe("metronome");
  });

  it("skips P-01 and P-02 when the shares are null", () => {
    expect(
      pickPersona(signals({ nightShare: null, morningShare: null })),
    ).toEqual({ id: "metronome", value: 120 });
    expect(
      pickPersona(
        signals({ nightShare: null, morningShare: null, newRepositories: 10 }),
      )?.id,
    ).toBe("builder");
  });

  it("P-03 marathoner: longest streak of 30 days or more", () => {
    expect(pickPersona(signals({ longestStreakDays: 30 }))).toEqual({
      id: "marathoner",
      value: 30,
    });
    expect(pickPersona(signals({ longestStreakDays: 29 }))?.id).toBe(
      "metronome",
    );
  });

  it("P-04 weekend warrior: weekend share of 35% or more", () => {
    expect(pickPersona(signals({ weekendShare: 0.35 }))).toEqual({
      id: "weekend-warrior",
      value: 0.35,
    });
    expect(pickPersona(signals({ weekendShare: 0.34 }))?.id).toBe("metronome");
  });

  describe("P-05 guardian", () => {
    it("matches above 1 review per pull request with at least 20 reviews", () => {
      expect(pickPersona(signals({ reviews: 60, pullRequests: 40 }))).toEqual({
        id: "guardian",
        value: 1.5,
      });
    });

    it("needs strictly more than 1 review per pull request", () => {
      expect(pickPersona(signals({ reviews: 40, pullRequests: 40 }))?.id).toBe(
        "metronome",
      );
    });

    it("needs at least 20 reviews", () => {
      expect(pickPersona(signals({ reviews: 19, pullRequests: 5 }))?.id).toBe(
        "metronome",
      );
      expect(pickPersona(signals({ reviews: 20, pullRequests: 5 }))?.id).toBe(
        "guardian",
      );
    });

    it("divides by 1 when there is no pull request", () => {
      expect(pickPersona(signals({ reviews: 25, pullRequests: 0 }))).toEqual({
        id: "guardian",
        value: 25,
      });
    });
  });

  it("P-06 polyglot: 3 languages or more over 3%", () => {
    expect(pickPersona(signals({ languagesOver3Percent: 3 }))).toEqual({
      id: "polyglot",
      value: 3,
    });
    expect(pickPersona(signals({ languagesOver3Percent: 2 }))?.id).toBe(
      "metronome",
    );
  });

  it("P-07 builder: 10 repositories created or more", () => {
    expect(pickPersona(signals({ newRepositories: 10 }))).toEqual({
      id: "builder",
      value: 10,
    });
    expect(pickPersona(signals({ newRepositories: 9 }))?.id).toBe("metronome");
  });

  describe("P-09 sprinter", () => {
    it("matches a busiest month of 40% or more", () => {
      expect(pickPersona(signals({ busiestMonthShare: 0.4 }))).toEqual({
        id: "sprinter",
        value: 0.4,
      });
      expect(pickPersona(signals({ busiestMonthShare: 0.39 }))?.id).toBe(
        "metronome",
      );
    });

    it("needs a period of at least 90 days", () => {
      expect(
        pickPersona(signals({ busiestMonthShare: 0.9, periodDays: 89 }))?.id,
      ).toBe("metronome");
      expect(
        pickPersona(signals({ busiestMonthShare: 0.9, periodDays: 90 }))?.id,
      ).toBe("sprinter");
    });
  });

  describe("P-10 comeback", () => {
    it("matches at twice the previous year, the value being the ratio", () => {
      expect(
        pickPersona(
          signals({ contributions: 1000, previousContributions: 500 }),
        ),
      ).toEqual({ id: "comeback", value: 2 });
    });

    it("does not match below twice", () => {
      expect(
        pickPersona(signals({ contributions: 999, previousContributions: 500 }))
          ?.id,
      ).toBe("metronome");
    });

    it("needs at least 50 contributions the previous year", () => {
      expect(
        pickPersona(signals({ contributions: 500, previousContributions: 49 }))
          ?.id,
      ).toBe("metronome");
      expect(
        pickPersona(signals({ contributions: 100, previousContributions: 50 }))
          ?.id,
      ).toBe("comeback");
      expect(
        pickPersona(signals({ contributions: 500, previousContributions: 0 }))
          ?.id,
      ).toBe("metronome");
    });
  });

  describe("P-11 collaborator", () => {
    it("matches 0.5 pull request and issue per commit or more", () => {
      expect(
        pickPersona(signals({ commits: 60, pullRequests: 30, issues: 5 })),
      ).toEqual({ id: "collaborator", value: 35 / 60 });
    });

    it("does not match below 0.5 per commit", () => {
      expect(
        pickPersona(signals({ commits: 100, pullRequests: 40, issues: 5 }))?.id,
      ).toBe("metronome");
    });

    it("needs at least 30 pull requests and issues", () => {
      expect(
        pickPersona(signals({ commits: 10, pullRequests: 20, issues: 9 }))?.id,
      ).toBe("metronome");
      expect(
        pickPersona(signals({ commits: 10, pullRequests: 20, issues: 10 }))?.id,
      ).toBe("collaborator");
    });

    it("divides by 1 when there is no commit", () => {
      expect(
        pickPersona(signals({ commits: 0, pullRequests: 30, issues: 0 })),
      ).toEqual({ id: "collaborator", value: 30 });
    });
  });

  describe("P-12 explorer", () => {
    it("matches 15 repositories with commits or more", () => {
      expect(
        pickPersona(
          signals({ repositoriesWithCommits: 15, topRepositoryShare: 0.2 }),
        ),
      ).toEqual({ id: "explorer", value: 15 });
      expect(
        pickPersona(
          signals({ repositoriesWithCommits: 14, topRepositoryShare: 0.2 }),
        )?.id,
      ).toBe("metronome");
    });

    it("needs the top repository below 30% of the commits", () => {
      expect(
        pickPersona(
          signals({ repositoriesWithCommits: 30, topRepositoryShare: 0.3 }),
        )?.id,
      ).toBe("metronome");
      expect(
        pickPersona(
          signals({ repositoriesWithCommits: 30, topRepositoryShare: 0.29 }),
        )?.id,
      ).toBe("explorer");
    });
  });

  it("P-13 minimalist: the value is the number of contributions", () => {
    expect(pickPersona(signals({ contributions: 12 }))).toEqual({
      id: "minimalist",
      value: 12,
    });
  });

  it("picks the rule with the highest score when two match", () => {
    // night owl 0.45 / 0.3 = 1.5, marathoner 40 / 30 = 1.33
    expect(
      pickPersona(signals({ nightShare: 0.45, longestStreakDays: 40 }))?.id,
    ).toBe("night-owl");
    // night owl 0.33 / 0.3 = 1.1, marathoner 60 / 30 = 2
    expect(
      pickPersona(signals({ nightShare: 0.33, longestStreakDays: 60 }))?.id,
    ).toBe("marathoner");
  });

  it("goes to the lower P number on equal scores", () => {
    // Both at exactly their threshold: score 1 each.
    expect(
      pickPersona(signals({ longestStreakDays: 30, newRepositories: 10 }))?.id,
    ).toBe("marathoner");
    expect(
      pickPersona(signals({ newRepositories: 10, nightShare: 0.3 }))?.id,
    ).toBe("night-owl");
  });

  it("caps the score at 3", () => {
    // Uncapped, builder would win (50 / 10 = 5 against 3.5 for marathoner).
    // Capped, both score 3 and the lower P number wins.
    expect(
      pickPersona(signals({ longestStreakDays: 105, newRepositories: 50 })),
    ).toEqual({ id: "marathoner", value: 105 });
    // The cap does not change the value.
    expect(pickPersona(signals({ newRepositories: 50 }))).toEqual({
      id: "builder",
      value: 50,
    });
  });
});
