# Stats

The exact definition of every number in a Wrapped and of the persona rules. Code in `src/lib/stats` and `src/lib/persona.ts` implements this document, and its unit tests check each definition and edge case. Changing a definition means changing this document in the same pull request.

## 1. Period

- A Wrapped covers one calendar **year Y**. The period starts on `Y-01-01T00:00:00Z` and ends at `Y-12-31T23:59:59Z`, or **now** for the current year (shown as "so far").
- Valid years: from the year the account was created up to the current year.
- **Days** are the days of GitHub's contribution calendar. GitHub assigns a commit to a day using the time zone recorded in the commit itself (the author's local time), and pull requests and issues using the time zone of the browser or API call that created them. Calendar days outside the period (the calendar starts on a Sunday) are ignored.
- The **day count of the period** is 365 or 366 for a past year, and the number of days from January 1 to today (UTC) for the current year.

## 2. Sources

All data comes from the GitHub GraphQL API, `user(login)`, read with a server token (no sign-in, [ADR-0011](adr/0011-no-sign-in-in-v1.md)):

| Source                                                                          | Used for                               |
| ------------------------------------------------------------------------------- | -------------------------------------- |
| `contributionsCollection(from, to)` for year Y                                  | S-01 to S-07, S-09 to S-14, S-16, S-17 |
| `contributionsCollection(from, to)` for year Y−1, same dates                    | S-08                                   |
| Commit history of the top repositories (`defaultBranchRef` → `history(author)`) | S-15                                   |
| `stargazers(orderBy: STARRED_AT)` on repositories owned by the user             | S-18                                   |

**Cost and query rules** (measured in the data spike, #5):

- The main query (both `contributionsCollection`, calendar and repositories), the S-15 sample and the first stargazers page cost **1 point each**: a Wrapped costs about 3 to 5 points, out of 5,000 per hour per token.
- `commitContributionsByRepository` accepts at most 100 repositories.
- Never select `authoredDate` or `committedDate` in the same query as `author { date }`: the API then returns `author.date` in UTC and the author's offset is lost.

**What GitHub counts as a contribution:** commits on the default branch (or `gh-pages`) of a repository that is not a fork, made with an email linked to the account; opened issues and pull requests; pull request reviews; created repositories. Contributions in private repositories are only included with the `read:user` scope, or as an anonymous count when the user chose to share private contribution counts.

**Private activity** (measured in the data spike, #5):

|                                                                                | Counted                                                          |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------- |
| Public contributions, detailed                                                 | ✅                                                               |
| Private contributions in the total and the calendar (S-01, S-09 to S-14)       | ✅ only if the user shows private contributions on their profile |
| Private contributions, count (S-07)                                            | ✅ only if shown on the profile                                  |
| Private contributions, detailed (S-02 to S-06, repositories, languages, hours) | ❌ never: not available without the `repo` scope                 |

## 3. Totals

| ID   | Stat                          | Definition                                                                                                                                                                                                            | GraphQL field                             |
| ---- | ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| S-01 | Total contributions           | All contributions in the period, private ones included when the user shows private contributions on their profile. It can exceed the sum of S-02 to S-07 by a few units: GitHub counts a few other contribution types | `contributionCalendar.totalContributions` |
| S-02 | Commits                       | Commits counted as contributions                                                                                                                                                                                      | `totalCommitContributions`                |
| S-03 | Pull requests                 | Pull requests opened                                                                                                                                                                                                  | `totalPullRequestContributions`           |
| S-04 | Issues                        | Issues opened                                                                                                                                                                                                         | `totalIssueContributions`                 |
| S-05 | Reviews                       | Pull request reviews left                                                                                                                                                                                             | `totalPullRequestReviewContributions`     |
| S-06 | Repositories created          | Repositories created in the period                                                                                                                                                                                    | `totalRepositoryContributions`            |
| S-07 | Private contributions (count) | Private contributions, **already included in S-01** and shown as "of which private". 0 when the user does not show private contributions on their profile                                                             | `restrictedContributionsCount`            |
| S-08 | Change vs previous year       | `round((S-01(Y) − S-01(Y−1)) / S-01(Y−1) × 100)`, in %. Y−1 uses the same dates (Jan 1 to the same day for the current year). `null` when S-01(Y−1) is 0                                                              | —                                         |

## 4. Rhythm

All rhythm stats use the days of the period (§1).

| ID   | Stat            | Definition                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ---- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S-09 | Calendar        | Every day of the period with its contribution count                                                                                                                                                                                                                                                                                                                                                                        |
| S-10 | Longest streak  | The longest run of consecutive days with at least one contribution, with its first and last day. It does not extend outside the period. Ties: the earliest run. `null` when S-01 is 0                                                                                                                                                                                                                                      |
| S-11 | Days off        | Days of the period with no contribution                                                                                                                                                                                                                                                                                                                                                                                    |
| S-12 | Busiest month   | The month with the most contributions. Ties: the earliest month. `null` when S-01 is 0                                                                                                                                                                                                                                                                                                                                     |
| S-13 | Busiest weekday | The weekday with the most contributions, summed over the period. Ties: the first in Monday → Sunday order. `null` when S-01 is 0                                                                                                                                                                                                                                                                                           |
| S-14 | Weekend share   | Contributions on Saturdays and Sundays divided by all contributions of the period, 0 to 1. `null` when S-01 is 0                                                                                                                                                                                                                                                                                                           |
| S-15 | Hour profile    | Number of commits for each hour 0–23, in the **author's local time**: the UTC offset of the commit's `author { date }`. Sample: commits authored by the user in the period on the default branch of the top 10 repositories of S-17, at most 25 per repository and per month, so the whole year is represented. `null` when the sample has fewer than 30 commits. Limit: commits made on a machine set to UTC count as UTC |

## 5. Languages and repositories

| ID   | Stat             | Definition                                                                                                                                                                                                                                                                                                                                                                    |
| ---- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S-16 | Top languages    | For each repository in `commitContributionsByRepository`, weight = the user's commit contributions in it, language = the repository's `primaryLanguage`. A language's share = the sum of its weights / the sum of all weights of repositories that have a primary language. Top 5 by share, the rest grouped as "Other". Commits only: pull requests and reviews do not count |
| S-17 | Top repositories | The 5 repositories with the most commit contributions from the user. Ties: alphabetical order of `owner/name`.                                                                                                                                                                                                                                                                |
| S-18 | Stars gained     | Stars received in the period on public repositories owned by the user. Counted on the 10 owned repositories with the most stars, reading stargazers newest first until before the period, at most 5 pages of 100 per repository. When a limit is reached, the value is shown as a lower bound (`1,000+`). `null` when the user owns no public repository                      |

## 6. Persona

Every Wrapped with at least one contribution gets exactly one persona. Each rule has a **value**, the user's own number: it decides the match and is shown on the persona slide ("41% of your commits after 10 pm"). Names and texts are in the message files, in English and French, in a fun and kind tone that never mocks.

**Choice:**

1. S-01 = 0: no persona, the empty-year story is shown (US-14).
2. S-01 from 1 to 49: P-13 Minimalist.
3. S-01 of 50 or more: every rule P-01 to P-12 except P-08 is checked. A rule matches when its value reaches the threshold and its other conditions hold. Its **score** is value / threshold, capped at 3: how far beyond the threshold the user is. The highest score wins; ties go to the lower P number. No match: P-08 Metronome.

A rule whose value is `null` is skipped (P-01 and P-02 when S-15 is `null`).

**Thresholds are provisional** until the calibration spike (#15). Target, on active accounts (S-01 ≥ 50): each persona wins for 3 to 15% of them, Metronome for at most 25%.

| ID   | Persona (EN / FR)                      | Value                                                                                               | Threshold | Other conditions                                                   |
| ---- | -------------------------------------- | --------------------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------ |
| P-01 | Night owl / Oiseau de nuit             | Share of the S-15 commits between 22:00 and 03:59                                                   | 35%       | —                                                                  |
| P-02 | Early bird / Lève-tôt                  | Share of the S-15 commits between 05:00 and 08:59                                                   | 30%       | —                                                                  |
| P-03 | Marathoner / Marathonien               | Longest streak (S-10), in days                                                                      | 30        | —                                                                  |
| P-04 | Weekend warrior / Guerrier du week-end | Weekend share (S-14)                                                                                | 35%       | —                                                                  |
| P-05 | Guardian / Gardien                     | Reviews per pull request: S-05 / max(S-03, 1)                                                       | above 1   | At least 20 reviews (S-05)                                         |
| P-06 | Polyglot / Polyglotte                  | Languages with at least 3% share (S-16, before the top 5 cut)                                       | 6         | —                                                                  |
| P-07 | Builder / Bâtisseur                    | Repositories created (S-06)                                                                         | 10        | —                                                                  |
| P-08 | Metronome / Métronome                  | Active days: days of the period with at least one contribution                                      | —         | Default when no other rule matches                                 |
| P-09 | Sprinter / Sprinteur                   | Share of S-01 made in the busiest month (S-12)                                                      | 40%       | The period lasts at least 90 days                                  |
| P-10 | Comeback / Grand retour                | S-01(Y) / S-01(Y−1), same dates as S-08; shown as the S-08 change                                   | 2 (+100%) | S-01(Y−1) of 50 or more                                            |
| P-11 | Collaborator / Collaborateur           | Pull requests and issues per commit: (S-03 + S-04) / max(S-02, 1)                                   | 0.5       | At least 30 pull requests and issues (S-03 + S-04)                 |
| P-12 | Explorer / Explorateur                 | Repositories with at least one commit contribution (`commitContributionsByRepository`, 100 at most) | 15        | The top repository holds less than 30% of the commit contributions |
| P-13 | Minimalist / Minimaliste               | Total contributions (S-01)                                                                          | —         | S-01 from 1 to 49                                                  |

## 7. Open questions

Answered in the data spike (#5) unless marked open.

| ID    | Question                                                                                                 | Answer                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ----- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| OQ-01 | Does `contributionCalendar.totalContributions` include restricted (private) contributions?               | **Yes.** On an account sharing private counts: 386 detailed + 838 restricted = 1,224, the calendar total. S-07 is shown as part of S-01, never added to it                                                                                                                                                                                                                                                                                             |
| OQ-02 | Does `author { date }` keep the author's UTC offset?                                                     | **Yes**, as long as `authoredDate`/`committedDate` are not selected in the same query (see §2). Offsets `-07:00`, `-08:00` and `+12:00` seen on one public account                                                                                                                                                                                                                                                                                     |
| OQ-03 | Cost of a full Wrapped, maximum of `maxRepositories`?                                                    | **About 3 to 5 points** (1 per query); **100 repositories** maximum                                                                                                                                                                                                                                                                                                                                                                                    |
| OQ-04 | What persona for a year with 1 to 49 contributions?                                                      | A dedicated persona, P-13 Minimalist: every contribution counts (§6)                                                                                                                                                                                                                                                                                                                                                                                   |
| OQ-05 | With `read:user` only, which private details are returned (repository names, languages, commit history)? | **None, and nothing more than a visitor sees.** When the profile shows private contributions, the owner gets the calendar total and the private count, like any visitor, but no private repository, language or commit history. When the profile hides them, a `read:user` token returns no private activity at all, even to the owner. Sign-in with `read:user` adds nothing: sign-in dropped from v1 ([ADR-0011](adr/0011-no-sign-in-in-v1.md), #14) |
| OQ-06 | Organization, bot or renamed account as username?                                                        | `user(login)` returns `null` for organizations, bots and unknown logins; `repositoryOwner(login) { __typename }` identifies organizations. Organization → "organizations are not supported" page; anything else → 404. Renamed accounts were not tested: their old login is treated as unknown                                                                                                                                                         |
