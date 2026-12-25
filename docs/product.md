# Product

Git Wrapped turns a developer's GitHub activity for one year into a short animated story, Spotify Wrapped–style, and a card they can share. This document defines the v1 scope. The exact meaning of each number lives in [stats.md](stats.md). The name and the domain, [gitwrapped.link](https://gitwrapped.link), are decided in [ADR-0014](adr/0014-name-and-domain.md).

## 1. Goals

1. Give any developer a fun, accurate look back at their year in code in under a minute.
2. Make it worth sharing: a link and an image that show the highlights.
3. Earn trust: no sign-in, nothing stored, public data only.

**Success at launch:** a Wrapped for any GitHub user in a few seconds, with private activity counted for users who show it on their profile; no leak of the server token (`S0` bug).

## 2. Users

- **Any developer**: types a username and a year, sees the Wrapped and shares it.
- **A developer with private activity**: enables "Include private contributions on my profile" on GitHub to have it counted.
- **Someone opening a shared link**: sees the same Wrapped and the share cards.

## 3. Scope

### 3.1 In v1

- Wrapped for one year, chosen by the user: the current year (so far) and past years since the account was created.
- One URL per Wrapped, `/{username}/{year}` (English) or `/fr/{username}/{year}`, built from public data with a server token and cached. No sign-in ([ADR-0011](adr/0011-no-sign-in-in-v1.md)).
- Private activity counted when the user shows private contributions on their profile, in the total, the calendar and the rhythm stats (see [stats §2](stats.md#2-sources)).
- A story of up to 14 slides (§4), where a slide with nothing to show is left out, and up to three share cards (images).
- Head to head: the current year of two users compared, with its own share card ([ADR-0017](adr/0017-head-to-head-in-scope.md)).
- English, French, German, Spanish, Italian and Brazilian Portuguese ([ADR-0006](adr/0006-i18n-next-intl.md)), chosen from the landing's language menu.
- Sound and music: a generated score and a few cues, on by default with a mute button ([design §8](design.md#8-voice-and-sound)).

### 3.2 Out of v1

- Organizations as subjects (a Wrapped for an org or a team).
- Other platforms (GitLab, Bitbucket), coding-time sources (WakaTime).
- Accounts, history, leaderboards, global stats: anything that needs storing user data ([ADR-0005](adr/0005-no-database.md)).
- Lines of code added or removed (too expensive to compute reliably).
- Sign-in and private details (private repositories, languages, hours): `read:user` does not expose them ([ADR-0011](adr/0011-no-sign-in-in-v1.md)).

## 4. User stories

Each story is accepted when its criteria hold on mobile and desktop, in every locale.

| ID    | Story                                                                | Acceptance criteria                                                                                                                                                                                                                                                                                                                        |
| ----- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| US-01 | As a visitor, I enter a username and a year and get the Wrapped      | The landing has a username field and a year selector (current year by default). Unknown user → a clear "user not found" page. Invalid year (future, before the account was created) → redirect to the closest valid year                                                                                                                   |
| US-02 | As a developer with private activity, I learn how to have it counted | The landing and the Wrapped explain, in one sentence with a link to GitHub's settings, how to enable "Include private contributions on my profile", and that the Wrapped updates within a few hours (cache)                                                                                                                                |
| US-03 | As a visitor, I move through the story                               | Tap/click right half or → to go forward, left half or ← to go back, hold or Space to pause. A progress bar shows the slides. Slides auto-advance unless paused or `prefers-reduced-motion` is set                                                                                                                                          |
| US-04 | Intro slide                                                          | Shows the avatar, the name and the year; says "so far" for the current year                                                                                                                                                                                                                                                                |
| US-05 | Total slide                                                          | Total contributions (S-01) and the change versus the previous year (S-08), hidden when there is no previous-year data                                                                                                                                                                                                                      |
| US-06 | Breakdown slide                                                      | Commits, pull requests, issues, reviews (S-02 to S-05), public activity. When the user shows private contributions, their count (S-07) is shown as "of which private"                                                                                                                                                                      |
| US-07 | Heatmap slide                                                        | The year as a contribution grid and the busiest month (S-12)                                                                                                                                                                                                                                                                               |
| US-08 | Streak slide                                                         | Longest streak with its dates (S-10) and days off (S-11)                                                                                                                                                                                                                                                                                   |
| US-09 | Rhythm slide                                                         | Busiest weekday (S-13), weekend share (S-14), and the hour profile (S-15) when available; otherwise the slide shows only the first two                                                                                                                                                                                                     |
| US-10 | Languages slide                                                      | Top 5 languages with their share (S-16)                                                                                                                                                                                                                                                                                                    |
| US-11 | Repositories slide                                                   | Top repositories (S-17), repositories created (S-06), stars gained (S-18) when available                                                                                                                                                                                                                                                   |
| US-12 | Persona slide                                                        | The persona chosen by the rules of [stats §6](stats.md#6-persona), with its name, a one-line explanation using the user's own number, in a fun and kind tone that never mocks. Each persona has its own color and animated pop shapes made in code (3D scenes, with SVG shapes as a fallback); the share cards show a picture of the scene |
| US-13 | Summary and share                                                    | Up to three share cards to swipe through (the year in code, its highlights, the persona), each on a background whose colour the visitor picks. Buttons: copy link, download the card shown, native share when available                                                                                                                    |
| US-14 | Empty year                                                           | A user with no contributions in the year gets a short, friendly story (intro + "quiet year" + share), not empty slides                                                                                                                                                                                                                     |
| US-15 | Head to head                                                         | From the landing, two logins open `/vs/{left}/{right}`: the score over the four rounds of [stats §9](stats.md#9-head-to-head), both profiles and a share panel. An unknown login is named; the same login twice gets its own message                                                                                                       |

## 5. Quality requirements

| ID     | Requirement                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR-01 | **Secrets.** The server token never reaches the browser, a log, a cache key or a share card. Only public GitHub data is used                                                                                                                                                                                                                                                                                                                                     |
| NFR-02 | **No user data kept.** No database, no cookie, no session, no stored Wrapped; only aggregated visit statistics, by Cloudflare Web Analytics ([ADR-0005](adr/0005-no-database.md), [ADR-0011](adr/0011-no-sign-in-in-v1.md), [ADR-0015](adr/0015-cloudflare-web-analytics.md))                                                                                                                                                                                    |
| NFR-03 | **Speed.** Wrapped from cache: first slide visible in under 1.5 s (p75, mobile 4G). Uncached: first slide under 5 s, with a loading screen; the commit sample for the hours streams in later ([architecture §4](architecture.md#4-data-flow))                                                                                                                                                                                                                    |
| NFR-04 | **Rate limit.** A Wrapped costs a bounded number of requests: 3 GraphQL points out of 5,000 per hour, up to 33 REST requests (30 for star history + up to 3 for public push events), and 1 public profile HTML fetch for achievements ([stats §2](stats.md#2-sources)). When the star history is rate limited, the Wrapped shows without the stars gained; when the server token is rate limited for GraphQL, show a clear "try again later" page, never a crash |
| NFR-05 | **Accessibility.** WCAG 2.2 AA: keyboard navigation, screen reader text for every number and chart, contrast, no auto-advance and no motion with `prefers-reduced-motion`                                                                                                                                                                                                                                                                                        |
| NFR-06 | **Mobile first.** Designed for a phone in portrait; works on desktop                                                                                                                                                                                                                                                                                                                                                                                             |
| NFR-07 | **i18n.** Every user-facing string in every locale; numbers and dates formatted for the locale                                                                                                                                                                                                                                                                                                                                                                   |
| NFR-08 | **Accuracy.** Every number follows its definition in [stats.md](stats.md) and is covered by a unit test                                                                                                                                                                                                                                                                                                                                                          |

## 6. Open questions

Tracked in [stats.md §7](stats.md#7-open-questions).
