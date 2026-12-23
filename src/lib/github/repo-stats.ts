import "server-only";
import { cacheLife } from "next/cache";
import { githubREST } from "./client";

/** The project's own repository, for the landing's star count and contributors. */
export const REPO = "manuelebeh/git-wrapped";
export const REPO_URL = `https://github.com/${REPO}`;

/** The people who made it, always shown on the landing. */
export const CREATORS = [
  "manuelebeh",
  "jeanphilz",
  "TheRossDjickso",
  "The-darknova",
] as const;

export interface RepoStats {
  stars: number;
  /** Contributors who are neither a creator nor a bot. */
  contributors: number;
}

interface RepoResponse {
  private: boolean;
  stargazers_count: number;
}

interface ContributorResponse {
  login: string;
  type: string;
}

/**
 * Stars and contributors of the repository, or null while it is private or when GitHub
 * cannot be reached: the landing then shows nothing for them. Cached, so the landing stays
 * prerendered and never waits on GitHub. A failure of either call is kept for a minute only,
 * not for hours: the stars or the contributors would otherwise vanish from the landing for an
 * hour after one failed call.
 */
export async function repoStats(): Promise<RepoStats | null> {
  "use cache";
  try {
    const repo = await githubREST<RepoResponse>({
      name: "repo",
      path: `/repos/${REPO}`,
    });
    // A private repository is visible to the server token: it must not show on the page.
    if (repo.private) {
      cacheLife("hours");
      return null;
    }
    let complete = true;
    const people = await githubREST<ContributorResponse[]>({
      name: "repo-contributors",
      path: `/repos/${REPO}/contributors?per_page=100`,
    }).catch(() => {
      complete = false;
      return [];
    });
    const creators: readonly string[] = CREATORS;
    const contributors = people.filter(
      (person) => person.type === "User" && !creators.includes(person.login),
    ).length;
    if (complete) cacheLife("hours");
    else cacheLife("minutes");
    return { stars: repo.stargazers_count, contributors };
  } catch {
    cacheLife("minutes");
    return null;
  }
}
