import { estimateHours, timeTone } from "@/lib/stats/portrait";
import type { WrappedStats } from "@/lib/stats/types";

/** A small seeded random generator, so the sample is the same on every build. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A busier autumn, so the heatmap has a clear peak. */
const MONTH_WEIGHT = [0.7, 0.8, 1, 0.9, 1, 0.8, 0.5, 0.6, 1.1, 1.5, 1.2, 0.9];

/**
 * The fictional year shown by the landing's story preview: no real account, every number
 * computed from one generated calendar so the slides agree with each other.
 */
export function sampleStats(year: number): WrappedStats {
  const random = seeded(2026);
  const calendar: WrappedStats["rhythm"]["calendar"] = [];
  for (
    let day = new Date(Date.UTC(year, 0, 1));
    day.getUTCFullYear() === year;
    day = new Date(day.getTime() + 86_400_000)
  ) {
    const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6;
    const off = random() < (weekend ? 0.55 : 0.12);
    const base = weekend ? 3 : 7;
    const count = off
      ? 0
      : Math.max(
          1,
          Math.round(base * MONTH_WEIGHT[day.getUTCMonth()] * (0.4 + random())),
        );
    calendar.push({ date: day.toISOString().slice(0, 10), count });
  }

  const contributions = calendar.reduce((sum, day) => sum + day.count, 0);
  const estimatedHours = estimateHours(calendar);
  const months = Array.from({ length: 12 }, () => 0);
  let longest = { days: 0, start: "", end: "" };
  let run = 0;
  calendar.forEach((day, i) => {
    months[Number(day.date.slice(5, 7)) - 1] += day.count;
    run = day.count > 0 ? run + 1 : 0;
    if (run > longest.days) {
      longest = { days: run, start: calendar[i - run + 1].date, end: day.date };
    }
  });

  return {
    username: "sample",
    name: null,
    avatarUrl: "",
    year,
    inProgress: false,
    totals: {
      contributions,
      commits: Math.round(contributions * 0.72),
      pullRequests: Math.round(contributions * 0.12),
      issues: Math.round(contributions * 0.05),
      reviews: Math.round(contributions * 0.11),
      newRepositories: 7,
      restricted: 0,
    },
    previousYearDelta: 23,
    rhythm: {
      calendar,
      longestStreak: longest,
      daysOff: calendar.filter((day) => day.count === 0).length,
      busiestMonth: months.indexOf(Math.max(...months)),
      busiestWeekday: 2,
      weekendShare: 0.14,
      hours: null,
    },
    languages: {
      top: [
        { name: "TypeScript", color: null, share: 0.46 },
        { name: "Rust", color: null, share: 0.21 },
        { name: "Go", color: null, share: 0.14 },
        { name: "Python", color: null, share: 0.09 },
        { name: "CSS", color: null, share: 0.06 },
      ],
      otherShare: 0.04,
    },
    topRepositories: [],
    starsGained: null,
    starsTotal: null,
    persona: null,
    portrait: {
      estimatedHours,
      timeTone: timeTone(estimatedHours, contributions),
      longestProject: {
        nameWithOwner: "sample/orbit",
        url: "https://github.com/sample/orbit",
        commits: Math.round(contributions * 0.34),
        primaryLanguage: "TypeScript",
        share: 0.34,
      },
      kinds: [
        { id: "interface", repositories: 4, commits: 800 },
        { id: "systems", repositories: 1, commits: 220 },
      ],
      uncommon: [{ nameWithOwner: "sample/lexer", language: "Zig" }],
      firstRepository: {
        nameWithOwner: "sample/hello",
        url: "https://github.com/sample/hello",
        createdAt: `${year - 4}-04-12T00:00:00Z`,
        language: "JavaScript",
      },
      pushes: { count: 128, complete: false },
      trophies: [
        { slug: "pull-shark", name: "Pull Shark", tier: "silver", times: "x2" },
        { slug: "starstruck", name: "Starstruck", tier: "bronze", times: null },
      ],
    },
  };
}
