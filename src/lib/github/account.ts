import "server-only";
import { cacheLife } from "next/cache";
import { githubGraphQL } from "./client";
import { GitHubNotFoundError } from "./errors";

export type AccountResult =
  | { status: "ok"; createdAt: string }
  | { status: "not-found" }
  | { status: "error" };

/**
 * When an account was created, and nothing else: a query far cheaper than a Wrapped, for the
 * landing form to offer only the years the account can have. Cached by lowercased login
 * (a creation date never changes; unknown logins and errors are retried sooner).
 */
export async function fetchAccount(username: string): Promise<AccountResult> {
  return fetchAccountCached(username.toLowerCase());
}

async function fetchAccountCached(login: string): Promise<AccountResult> {
  "use cache";
  try {
    const { user } = await githubGraphQL<{
      user: { createdAt: string } | null;
    }>({
      name: "account-created",
      query: "query($login: String!) { user(login: $login) { createdAt } }",
      variables: { login },
    });
    if (!user) {
      cacheLife("minutes");
      return { status: "not-found" };
    }
    cacheLife("days");
    return { status: "ok", createdAt: user.createdAt };
  } catch (error) {
    if (error instanceof GitHubNotFoundError) {
      cacheLife("minutes");
      return { status: "not-found" };
    }
    cacheLife("seconds");
    return { status: "error" };
  }
}
