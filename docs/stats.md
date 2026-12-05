# Stats

The exact definition of every number in a Wrapped and of the persona rules. Code in `src/lib/stats` and `src/lib/persona.ts` implements this document, and its unit tests check each definition and edge case. Changing a definition means changing this document in the same pull request.

## 1. Period

- A Wrapped covers one calendar **year Y**. The period starts on `Y-01-01T00:00:00Z` and ends at `Y-12-31T23:59:59Z`, or **now** for the current year (shown as "so far").
- Valid years: from the year the account was created up to the current year.
- **Days** are the days of GitHub's contribution calendar. GitHub assigns a commit to a day using the time zone recorded in the commit itself (the author's local time), and pull requests and issues using the time zone of the browser or API call that created them. Calendar days outside the period (the calendar starts on a Sunday) are ignored.
- The **day count of the period** is 365 or 366 for a past year, and the number of days from January 1 to today (UTC) for the current year.

## 2. Sources

All data comes from the GitHub GraphQL API, `user(login)` or `viewer`:

| Source                                                                          | Used for                               |
| ------------------------------------------------------------------------------- | -------------------------------------- |
| `contributionsCollection(from, to)` for year Y                                  | S-01 to S-07, S-09 to S-14, S-16, S-17 |
| `contributionsCollection(from, to)` for year Y−1, same dates                    | S-08                                   |
| Commit history of the top repositories (`defaultBranchRef` → `history(author)`) | S-15                                   |
| `stargazers(orderBy: STARRED_AT)` on repositories owned by the user             | S-18                                   |

**What GitHub counts as a contribution:** commits on the default branch (or `gh-pages`) of a repository that is not a fork, made with an email linked to the account; opened issues and pull requests; pull request reviews; created repositories. Contributions in private repositories are only included with the `read:user` scope, or as an anonymous count when the user chose to share private contribution counts.

**Availability by mode:**

|                                          | Public mode (server token)           | Full mode (owner's token, `read:user`)                |
| ---------------------------------------- | ------------------------------------ | ----------------------------------------------------- |
| Public contributions                     | ✅                                   | ✅                                                    |
| Private contributions, detailed          | ❌                                   | ✅                                                    |
| Private contributions, count only (S-07) | ✅ if the user shares private counts | not needed: already in the totals                     |
| Private repository names and languages   | ❌                                   | ✅ (shown to the owner only, never on the share card) |

## 3. Totals

| ID   | Stat                          | Definition                                                                                                                                               | GraphQL field                                                              |
| ---- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| S-01 | Total contributions           | All contributions in the period                                                                                                                          | `contributionCalendar.totalContributions` (see [OQ-01](#7-open-questions)) |
| S-02 | Commits                       | Commits counted as contributions                                                                                                                         | `totalCommitContributions`                                                 |
| S-03 | Pull requests                 | Pull requests opened                                                                                                                                     | `totalPullRequestContributions`                                            |
| S-04 | Issues                        | Issues opened                                                                                                                                            | `totalIssueContributions`                                                  |
| S-05 | Reviews                       | Pull request reviews left                                                                                                                                | `totalPullRequestReviewContributions`                                      |
| S-06 | Repositories created          | Repositories created in the period                                                                                                                       | `totalRepositoryContributions`                                             |
| S-07 | Private contributions (count) | Contributions the viewer cannot see in detail. Public mode only; 0 when the user does not share private counts                                           | `restrictedContributionsCount`                                             |
| S-08 | Change vs previous year       | `round((S-01(Y) − S-01(Y−1)) / S-01(Y−1) × 100)`, in %. Y−1 uses the same dates (Jan 1 to the same day for the current year). `null` when S-01(Y−1) is 0 | —                                                                          |

## 4. Rhythm

All rhythm stats use the days of the period (§1).

| ID   | Stat            | Definition                                                                                                                                                                                                                                                                                                                                                  |
| ---- | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S-09 | Calendar        | Every day of the period with its contribution count                                                                                                                                                                                                                                                                                                         |
| S-10 | Longest streak  | The longest run of consecutive days with at least one contribution, with its first and last day. It does not extend outside the period. Ties: the earliest run. `null` when S-01 is 0                                                                                                                                                                       |
| S-11 | Days off        | Days of the period with no contribution                                                                                                                                                                                                                                                                                                                     |
| S-12 | Busiest month   | The month with the most contributions. Ties: the earliest month. `null` when S-01 is 0                                                                                                                                                                                                                                                                      |
| S-13 | Busiest weekday | The weekday with the most contributions, summed over the period. Ties: the first in Monday → Sunday order. `null` when S-01 is 0                                                                                                                                                                                                                            |
| S-14 | Weekend share   | Contributions on Saturdays and Sundays divided by all contributions of the period, 0 to 1. `null` when S-01 is 0                                                                                                                                                                                                                                            |
| S-15 | Hour profile    | Number of commits for each hour 0–23, in the **author's local time** (the UTC offset stored in the commit's author date, see [OQ-02](#7-open-questions)). Sample: commits authored by the user in the period on the default branch of the top 10 repositories of S-17, at most 100 commits per repository. `null` when the sample has fewer than 30 commits |

## 5. Languages and repositories

| ID   | Stat             | Definition                                                                                                                                                                                                                                                                                                                                                                    |
| ---- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S-16 | Top languages    | For each repository in `commitContributionsByRepository`, weight = the user's commit contributions in it, language = the repository's `primaryLanguage`. A language's share = the sum of its weights / the sum of all weights of repositories that have a primary language. Top 5 by share, the rest grouped as "Other". Commits only: pull requests and reviews do not count |
| S-17 | Top repositories | The 5 repositories with the most commit contributions from the user. Ties: alphabetical order of `owner/name`. In full mode this can include private repositories (owner only)                                                                                                                                                                                                |
| S-18 | Stars gained     | Stars received in the period on public repositories owned by the user. Counted on the 10 owned repositories with the most stars, reading stargazers newest first until before the period, at most 5 pages of 100 per repository. When a limit is reached, the value is shown as a lower bound (`1,000+`). `null` when the user owns no public repository                      |

## 6. Persona

Rules are checked in order; the **first match wins**. Every rule needs S-01 ≥ 50; below that, see [OQ-04](#7-open-questions). Rules based on S-15 are skipped when S-15 is `null`.

| ID   | Persona         | Rule                                                                         |
| ---- | --------------- | ---------------------------------------------------------------------------- |
| P-01 | Night owl       | At least 35% of the S-15 commits between 22:00 and 03:59                     |
| P-02 | Early bird      | At least 30% of the S-15 commits between 05:00 and 08:59                     |
| P-03 | Marathoner      | Longest streak (S-10) of 30 days or more                                     |
| P-04 | Weekend warrior | Weekend share (S-14) of 35% or more                                          |
| P-05 | Guardian        | Reviews (S-05) above pull requests (S-03), and at least 20 reviews           |
| P-06 | Polyglot        | 6 or more languages with at least 3% share each (S-16, before the top 5 cut) |
| P-07 | Builder         | 10 or more repositories created (S-06)                                       |
| P-08 | Metronome       | Default: no other rule matched                                               |

Each persona slide explains the match with the user's own number ("41% of your commits after 10 pm").

## 7. Open questions

To settle in the data spike before or during phase 2. Each answer updates this document.

| ID    | Question                                                                                                                                                                               | Impact                                               |
| ----- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| OQ-01 | Does `contributionCalendar.totalContributions` include restricted (private) contributions, in public mode and in full mode?                                                            | S-01, and whether S-07 is added to it or shown apart |
| OQ-02 | Does the commit author date (`author.date`, a `GitTimestamp`) keep the author's UTC offset through the API? If not, S-15 falls back to the viewer's time zone                          | S-15, P-01, P-02                                     |
| OQ-03 | What does a full Wrapped cost in GraphQL points (5,000 points per hour per token)? What is the maximum for `commitContributionsByRepository(maxRepositories)` (default 25)?            | NFR-04, S-16, S-17                                   |
| OQ-04 | What persona for a year with 1 to 49 contributions: Metronome, or a dedicated one?                                                                                                     | §6                                                   |
| OQ-05 | With `read:user`, which private details are returned: repository names, languages, commit history for S-15?                                                                            | Full mode, S-15 to S-17                              |
| OQ-06 | The username is an organization, a bot or a renamed account: what do we show? Proposed: "not supported" page for organizations and bots, follow GitHub's redirect for renamed accounts | US-01                                                |
