import { type ReactNode, Suspense } from "react";
import { fetchCommitSample } from "@/lib/github/fetch-wrapped";
import type { RawGitHubData } from "@/lib/github/types";
import { computeStatsWithSample } from "@/lib/stats/compute";
import type { WrappedStats } from "@/lib/stats/types";

type Render = (stats: WrappedStats) => ReactNode;

async function SampledStats({
  data,
  children,
}: {
  data: RawGitHubData;
  children: Render;
}) {
  return children(computeStatsWithSample(data, await fetchCommitSample(data)));
}

/**
 * Server component for the parts of a slide that need the commit sample (S-15: the hours,
 * and the persona). The story shows at once; this part streams in when the sample arrives
 * (docs/architecture.md §4), and falls back to the stats without hours if it fails.
 */
export function WithCommitSample({
  data,
  fallback,
  children,
}: {
  data: RawGitHubData;
  /** Shown until the sample arrives, if the slide is reached before. */
  fallback: ReactNode;
  children: Render;
}) {
  return (
    <Suspense fallback={fallback}>
      <SampledStats data={data}>{children}</SampledStats>
    </Suspense>
  );
}
