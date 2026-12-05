import "server-only";
import type { RawGitHubData } from "./types";

/** Public data for a Wrapped, cached ("use cache" + cacheLife) and keyed by username and year. */
export async function fetchWrapped(
  _username: string,
  _year: number,
): Promise<RawGitHubData> {
  throw new Error("Not implemented");
}
