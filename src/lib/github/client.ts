import "server-only";

const GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";

/**
 * Minimal GraphQL client, used with the server token (GITHUB_TOKEN): public data only.
 * Never logs the token or a response body.
 */
export async function githubGraphQL<T>(
  _query: string,
  _variables: Record<string, unknown>,
): Promise<T> {
  void GITHUB_GRAPHQL_URL;
  throw new Error("Not implemented");
}
