import "server-only";

const GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";

/**
 * Minimal GraphQL client.
 * Public mode: GITHUB_TOKEN (server token, shared cache).
 * Connected mode: the user's OAuth token (read:user), never cached across users.
 */
export async function githubGraphQL<T>(
  _query: string,
  _variables: Record<string, unknown>,
  _token: string,
): Promise<T> {
  void GITHUB_GRAPHQL_URL;
  throw new Error("Not implemented");
}
