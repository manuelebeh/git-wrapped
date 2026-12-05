// Shape of the raw GraphQL responses we keep (filled in with the queries).
export interface RawGitHubData {
  user: unknown;
  contributions: unknown;
  previousYearContributions: unknown;
  commitTimestamps: string[];
}
