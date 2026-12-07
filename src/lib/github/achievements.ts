import type { RawTrophy } from "./types";

// GitHub does not expose achievements on the public API. They are printed on the
// public profile, twice (wide and narrow). This reads that markup and keeps one of each.

const ACHIEVEMENT = /achievement=([a-z0-9-]+)[^"]*"([\s\S]*?)<\/a>/g;

/** Achievements in profile order, duplicates dropped. */
export function parseAchievements(html: string): RawTrophy[] {
  const start = html.indexOf("achievement=");
  if (start < 0) return [];
  const slice = html.slice(start, start + 80_000);
  const out: RawTrophy[] = [];
  const seen = new Set<string>();
  for (const match of slice.matchAll(ACHIEVEMENT)) {
    const slug = match[1];
    if (seen.has(slug)) continue;
    const chunk = match[2];
    const name = chunk.match(/alt="Achievement:\s*([^"]+)"/)?.[1];
    if (!name) continue;
    seen.add(slug);
    const tier = chunk.match(
      /achievement-tier-label--(bronze|silver|gold)/,
    )?.[1] as RawTrophy["tier"] | undefined;
    out.push({
      slug,
      name,
      tier: tier ?? null,
      times: chunk.match(/>(x\d+)</)?.[1] ?? null,
    });
  }
  return out;
}
