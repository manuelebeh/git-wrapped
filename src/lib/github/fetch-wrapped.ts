import "server-only";
import type { RawGitHubData } from "./types";

/** Public mode, cached ("use cache" + cacheLife) and keyed by username/year. */
export async function fetchPublicWrapped(
  _username: string,
  _year: number,
): Promise<RawGitHubData> {
  throw new Error("Not implemented");
}

/** Connected mode, uncached. */
export async function fetchViewerWrapped(
  _token: string,
  _year: number,
): Promise<RawGitHubData> {
  throw new Error("Not implemented");
}
