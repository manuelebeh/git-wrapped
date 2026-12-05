# Product

Dev Wrapped turns a developer's GitHub activity for one year into a short animated story, Spotify Wrapped–style, and a card they can share. This document defines the v1 scope. The exact meaning of each number lives in [stats.md](stats.md).

## 1. Goals

1. Give any developer a fun, accurate look back at their year in code in under a minute.
2. Make it worth sharing: a link and an image that show the highlights.
3. Earn trust: read-only access, nothing stored, private data never exposed.

**Success at launch:** a Wrapped for any public GitHub user in a few seconds; signed-in users see their private activity counted; no private data leak (`S0` bug).

## 2. Users

- **Any developer**, without signing in: types a username, sees the public Wrapped.
- **The owner**, signed in with GitHub: sees their full Wrapped, private activity included, and shares it.
- **Someone opening a shared link**: sees the public Wrapped and the share card.

## 3. Scope

### 3.1 In v1

- Wrapped for one year, chosen by the user: the current year (so far) and past years since the account was created.
- Two modes on a single URL `/{locale}/{username}/{year}` ([ADR-0002](adr/0002-two-modes-one-url.md)):
  - **Public**: public activity, read with a server token, cached.
  - **Full**: shown only to the owner when signed in (`read:user`, [ADR-0003](adr/0003-read-user-scope-only.md)), never cached across users.
- A 10-slide story (§4) and a share card (image).
- English and French ([ADR-0006](adr/0006-i18n-next-intl.md)).

### 3.2 Out of v1

- Organizations as subjects (a Wrapped for an org or a team).
- Other platforms (GitLab, Bitbucket), coding-time sources (WakaTime).
- Accounts, history, leaderboards, global stats: anything that needs storing user data ([ADR-0005](adr/0005-no-database.md)).
- Lines of code added or removed (too expensive to compute reliably).
- Comparing two users.

## 4. User stories

Each story is accepted when its criteria hold in both modes, unless stated otherwise, on mobile and desktop, in both locales.

| ID    | Story                                                           | Acceptance criteria                                                                                                                                                                                                      |
| ----- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| US-01 | As a visitor, I enter a username and a year and get the Wrapped | The landing has a username field and a year selector (current year by default). Unknown user → a clear "user not found" page. Invalid year (future, before the account was created) → redirect to the closest valid year |
| US-02 | As the owner, I sign in with GitHub to see my full Wrapped      | Sign-in asks for `read:user` only. After sign-in I land on my own Wrapped for the year I was viewing. Signing out removes the session and revokes the token                                                              |
| US-03 | As a visitor, I move through the story                          | Tap/click right half or → to go forward, left half or ← to go back, hold or Space to pause. A progress bar shows the slides. Slides auto-advance unless paused or `prefers-reduced-motion` is set                        |
| US-04 | Intro slide                                                     | Shows the avatar, the name and the year; says "so far" for the current year                                                                                                                                              |
| US-05 | Total slide                                                     | Total contributions (S-01) and the change versus the previous year (S-08), hidden when there is no previous-year data                                                                                                    |
| US-06 | Breakdown slide                                                 | Commits, pull requests, issues, reviews (S-02 to S-05). In full mode, private contributions are included in the counts; in public mode, the shared private count (S-07) is shown as "of which private" when non-zero     |
| US-07 | Heatmap slide                                                   | The year as a contribution grid and the busiest month (S-12)                                                                                                                                                             |
| US-08 | Streak slide                                                    | Longest streak with its dates (S-10) and days off (S-11)                                                                                                                                                                 |
| US-09 | Rhythm slide                                                    | Busiest weekday (S-13), weekend share (S-14), and the hour profile (S-15) when available; otherwise the slide shows only the first two                                                                                   |
| US-10 | Languages slide                                                 | Top 5 languages with their share (S-16)                                                                                                                                                                                  |
| US-11 | Repositories slide                                              | Top repositories (S-17), repositories created (S-06), stars gained (S-18) when available                                                                                                                                 |
| US-12 | Persona slide                                                   | The persona (P-xx) with its name, a one-line explanation based on the user's numbers, and an illustration                                                                                                                |
| US-13 | Summary and share                                               | A summary card with the highlights. Buttons: copy link, download image, native share when available. The shared link and image only contain public-mode data                                                             |
| US-14 | Empty year                                                      | A user with no contributions in the year gets a short, friendly story (intro + "quiet year" + share), not empty slides                                                                                                   |

## 5. Quality requirements

| ID     | Requirement                                                                                                                                                                                                                                  |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-01 | **Privacy.** Data fetched with a user's token is never put in a shared cache, logged, sent to the client beyond what the slides show, or shown on a public URL or the share card. The token never reaches the browser                        |
| NFR-02 | **Nothing stored.** No database. The only state is the session cookie ([ADR-0005](adr/0005-no-database.md))                                                                                                                                  |
| NFR-03 | **Speed.** Public Wrapped from cache: first slide visible in under 1.5 s (p75, mobile 4G). Uncached or full mode: under 5 s, with a loading screen                                                                                           |
| NFR-04 | **Rate limit.** A Wrapped costs a bounded number of GraphQL points: about 3 to 5 measured ([stats §2](stats.md#2-sources)), out of 5,000 per hour. When the server token is rate limited, show a clear "try again later" page, never a crash |
| NFR-05 | **Accessibility.** WCAG 2.2 AA: keyboard navigation, screen reader text for every number and chart, contrast, no auto-advance and no motion with `prefers-reduced-motion`                                                                    |
| NFR-06 | **Mobile first.** Designed for a phone in portrait; works on desktop                                                                                                                                                                         |
| NFR-07 | **i18n.** Every user-facing string in both locales; numbers and dates formatted for the locale                                                                                                                                               |
| NFR-08 | **Accuracy.** Every number follows its definition in [stats.md](stats.md) and is covered by a unit test                                                                                                                                      |

## 6. Open questions

Tracked in [stats.md §7](stats.md#7-open-questions).
