import type { RawGitHubData } from "@/lib/github/types";
import type {
  Portrait,
  PortraitKind,
  PortraitProject,
  ProjectKind,
  TimeTone,
  UncommonProject,
} from "./types";

// Portrait of the year (docs/stats.md §8). Pure: no fetch, no clock.

/** Minutes credited to one contribution, before the daily cap. */
const MINUTES_PER_CONTRIBUTION = 22;
/** A day never counts as more than a long sitting. */
const MAX_MINUTES_PER_DAY = 12 * 60;

const KIND_OF: Record<string, ProjectKind> = {
  JavaScript: "interface",
  TypeScript: "interface",
  HTML: "interface",
  CSS: "interface",
  SCSS: "interface",
  Less: "interface",
  Vue: "interface",
  Svelte: "interface",
  PHP: "interface",
  Ruby: "interface",
  Elm: "interface",
  CoffeeScript: "interface",
  Swift: "mobile",
  Kotlin: "mobile",
  Dart: "mobile",
  "Objective-C": "mobile",
  "Objective-C++": "mobile",
  C: "systems",
  "C++": "systems",
  Rust: "systems",
  Go: "systems",
  Zig: "systems",
  Assembly: "systems",
  D: "systems",
  Nim: "systems",
  Crystal: "systems",
  Python: "lab",
  R: "lab",
  Julia: "lab",
  "Jupyter Notebook": "lab",
  MATLAB: "lab",
  Lua: "games",
  GDScript: "games",
  GLSL: "games",
  HLSL: "games",
  Solidity: "chain",
  Vyper: "chain",
  Move: "chain",
  Cairo: "chain",
  Markdown: "words",
  MDX: "words",
  TeX: "words",
};

/** Languages few accounts ship. A hit here is the "you are particular" line. */
const UNCOMMON = new Set([
  "Svelte",
  "Elm",
  "Zig",
  "Nim",
  "Crystal",
  "Haskell",
  "Elixir",
  "Clojure",
  "OCaml",
  "F#",
  "Scala",
  "Erlang",
  "Fortran",
  "COBOL",
  "Solidity",
  "Vyper",
  "Move",
  "Cairo",
  "Lua",
  "GDScript",
  "Assembly",
  "PureScript",
  "ReScript",
  "Gleam",
  "Roc",
  "Lean",
  "Coq",
  "Agda",
  "Prolog",
  "Ada",
  "Perl",
  "Groovy",
  "Vim Script",
  "Emacs Lisp",
  "Nix",
  "GLSL",
  "HLSL",
  "Cuda",
  "WGSL",
  "Brainfuck",
  "Hack",
  "Pascal",
  "Common Lisp",
  "Scheme",
  "Racket",
  "Idris",
  "Pony",
  "WebAssembly",
  "Objective-C",
  "Objective-C++",
]);

/** A name that is rare even when the language is ordinary. */
const NICHE_NAME =
  /compiler|kernel|emulator|interpreter|raytracer|osdev|unikernel|blockchain|cpu|virtual-machine|\bvm\b/i;

/**
 * S-19: hours implied by the calendar. Each contribution is
 * MINUTES_PER_CONTRIBUTION, and a day is capped at 12 hours.
 */
export function estimateHours(calendar: { count: number }[]): number {
  let minutes = 0;
  for (const day of calendar) {
    if (day.count <= 0) continue;
    minutes += Math.min(
      MAX_MINUTES_PER_DAY,
      day.count * MINUTES_PER_CONTRIBUTION,
    );
  }
  return Math.round(minutes / 60);
}

/**
 * The time-slide joke. Rewriting Google outranks the single status;
 * a short year is quiet; the rest is a steady pace.
 */
export function timeTone(hours: number, contributions: number): TimeTone {
  if (hours >= 1600 || contributions >= 4500) return "google";
  if (hours >= 700) return "bachelor";
  if (hours < 40) return "quiet";
  return "steady";
}

/** Owned repositories show their name only; others keep owner/name. */
export function shortRepoName(nameWithOwner: string, username: string): string {
  const [owner, name] = nameWithOwner.split("/");
  if (!name) return nameWithOwner;
  return owner.toLowerCase() === username.toLowerCase() ? name : nameWithOwner;
}

export function projectKind(language: string | null): ProjectKind {
  if (!language) return "other";
  return KIND_OF[language] ?? "other";
}

export function computePortrait(raw: RawGitHubData): Portrait {
  const calendar = raw.contributions.contributionCalendar.weeks.flatMap(
    (week) =>
      week.contributionDays.map((day) => ({ count: day.contributionCount })),
  );
  const contributions =
    raw.contributions.contributionCalendar.totalContributions;
  const estimatedHours = estimateHours(calendar);
  const repos = raw.contributions.commitContributionsByRepository;
  const commitTotal = repos.reduce(
    (sum, entry) => sum + entry.contributions.totalCount,
    0,
  );

  return {
    estimatedHours,
    timeTone: timeTone(estimatedHours, contributions),
    longestProject: longestProject(repos, commitTotal),
    kinds: kindsOf(repos),
    uncommon: uncommonProjects(repos),
    firstRepository: raw.firstRepository
      ? {
          nameWithOwner: raw.firstRepository.nameWithOwner,
          url: raw.firstRepository.url,
          createdAt: raw.firstRepository.createdAt,
          language: raw.firstRepository.language,
        }
      : null,
    pushes: raw.pushes ?? null,
    trophies: raw.trophies ?? [],
  };
}

function longestProject(
  repos: RawGitHubData["contributions"]["commitContributionsByRepository"],
  commitTotal: number,
): PortraitProject | null {
  const best = [...repos].sort(
    (a, b) =>
      b.contributions.totalCount - a.contributions.totalCount ||
      a.repository.nameWithOwner.localeCompare(
        b.repository.nameWithOwner,
        "en",
      ),
  )[0];
  if (!best || best.contributions.totalCount <= 0 || commitTotal <= 0)
    return null;
  return {
    nameWithOwner: best.repository.nameWithOwner,
    url: best.repository.url,
    commits: best.contributions.totalCount,
    primaryLanguage: best.repository.primaryLanguage?.name ?? null,
    share: best.contributions.totalCount / commitTotal,
  };
}

function kindsOf(
  repos: RawGitHubData["contributions"]["commitContributionsByRepository"],
): PortraitKind[] {
  const byKind = new Map<ProjectKind, PortraitKind>();
  for (const entry of repos) {
    if (entry.contributions.totalCount <= 0) continue;
    const id = projectKind(entry.repository.primaryLanguage?.name ?? null);
    const current = byKind.get(id) ?? { id, repositories: 0, commits: 0 };
    current.repositories += 1;
    current.commits += entry.contributions.totalCount;
    byKind.set(id, current);
  }
  return [...byKind.values()].sort(
    (a, b) => b.commits - a.commits || a.id.localeCompare(b.id),
  );
}

function uncommonProjects(
  repos: RawGitHubData["contributions"]["commitContributionsByRepository"],
): UncommonProject[] {
  return [...repos]
    .filter((entry) => entry.contributions.totalCount > 0)
    .filter((entry) => {
      const language = entry.repository.primaryLanguage?.name ?? null;
      const name = entry.repository.nameWithOwner.split("/")[1] ?? "";
      return (
        (language !== null && UNCOMMON.has(language)) || NICHE_NAME.test(name)
      );
    })
    .sort(
      (a, b) =>
        b.contributions.totalCount - a.contributions.totalCount ||
        a.repository.nameWithOwner.localeCompare(
          b.repository.nameWithOwner,
          "en",
        ),
    )
    .slice(0, 2)
    .map((entry) => ({
      nameWithOwner: entry.repository.nameWithOwner,
      language: entry.repository.primaryLanguage?.name ?? null,
    }));
}
