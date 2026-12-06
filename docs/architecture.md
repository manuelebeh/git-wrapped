# Architecture

How the app is built: routes, modules, how data flows, and what must never leak. Decisions behind it are in [adr/](adr/README.md).

## 1. Stack

Next.js 16 App Router with Cache Components and partial prerendering ([ADR-0001](adr/0001-nextjs-cache-components.md)), TypeScript 7, Tailwind 4, next-intl ([ADR-0006](adr/0006-i18n-next-intl.md)), Motion for animations, `next/og` for the share image, Vitest, Biome ([ADR-0007](adr/0007-biome.md)), pnpm ([ADR-0008](adr/0008-pnpm-supply-chain.md)). Deployed on Vercel. No database ([ADR-0005](adr/0005-no-database.md)) and no sign-in ([ADR-0011](adr/0011-no-sign-in-in-v1.md)).

## 2. Routes

| Route                                         | Role                                                                                         |
| --------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `src/proxy.ts`                                | Locale detection and redirect (next-intl)                                                    |
| `/[locale]`                                   | Landing: username and year, how to include private contributions                             |
| `/[locale]/[username]/[year]`                 | The Wrapped                                                                                  |
| `/api/og/[locale]/[username]/[year]/[format]` | Share card image (PNG): `story` 1080 × 1920 to download, `link` 1200 × 630 for link previews |

## 3. Modules

```
src/lib/github/      GraphQL client, queries, fetching (server only)
src/lib/stats/       raw GitHub data → WrappedStats: pure functions, unit tested
src/lib/persona.ts   persona rules (stats §6)
src/components/story/  story engine (client) and one component per slide
src/components/persona/  persona names, keys and pop shapes, shared by the slide and the card
src/components/card/   share card: content, layout for next/og, static fonts
```

Rules:

- `lib/github` imports `server-only`: it can never end up in the client bundle, and neither can the server token.
- All GitHub calls go through `githubGraphQL()` or `githubREST()` (`lib/github/client.ts`). It throws typed errors (`lib/github/errors.ts`): not found, rate limited (with the reset time), unauthorized (server token missing or rejected), API error (network, timeout after 15 s, HTTP or GraphQL error). Pages turn them into the cases of §6. No automatic retry.
- `lib/stats` and `persona.ts` are pure: no fetch, no clock, no time zone of the machine. Everything they need is passed in, so they are tested with fixtures.
- A Wrapped's link preview comes from `generateMetadata` on its page: title, description, `og:image` and `twitter:image` (the `link` card), canonical and language alternates. Link preview bots get it in the head (Next's blocking metadata for bots). Absolute URLs use `siteUrl()` (`src/lib/site.ts`): `SITE_URL`, else the Vercel deployment's address, else localhost.
- The share card is drawn by `next/og` (Satori): flexbox and inline styles only, no CSS variables (colours come from `COLOURS` in `src/lib/design/chapters.ts`), only SVG elements inside `<svg>` (the persona shapes are unfolded first), and static fonts: Satori cannot read the variable Archivo of the story, so the card ships static instances of it (OFL, `src/components/card/fonts/`).
- Slides receive a `WrappedStats` object (`src/lib/stats/types.ts`): plain, serializable data, already computed on the server.

## 4. Data flow

```
request /fr/octocat/2025
  └─ page (server)
       ├─ fetchWrapped("octocat", 2025)        "use cache": main GraphQL query, then the star history (REST)
       │    → not-found / organization / rate-limited / error → error pages (§6)
       ├─ computeStats(data, null) → first slides stream in, behind the loading screen
       └─ fetchCommitSample(data)              "use cache": pull request and repository commits (S-15)
            → streamed: the rhythm hours and the persona complete when it arrives
```

The commit sample is the slowest part (2 to 5 s measured), so the first slides never wait for it. A slide that needs it (rhythm hours, persona) wraps that part in `WithCommitSample` (`src/components/story/`): a Suspense boundary around a server component that awaits the sample and calls `computeStatsWithSample`. The story starts at once; that part arrives later in the same response, and shows a short "one moment" state if the slide is reached first. If it fails, S-15 is `null` and the Wrapped still shows. The share card (`/api/og/…`) reads the same cached data.

Measured on active public accounts: `fetchWrapped` 1.3 to 3.8 s, `fetchCommitSample` 2.4 to 4.6 s, uncached.

## 5. Cache and secrets

- All data is public. GitHub responses are cached with `"use cache"`, keyed by the lowercased login and the year: `cacheLife("hours")` for users, `"minutes"` for unknown logins and organizations, `"seconds"` for rate limits and GitHub errors. The shell of the page is prerendered.
- Expected outcomes (not found, organization, rate limited, error) are returned as values, not thrown: an error thrown inside `"use cache"` loses its class and, in production, its message.
- The server token (`GITHUB_TOKEN`, a fine-grained token with no permission) is only read in `lib/github`. It is never passed to a client component, logged, or put in a cache key.
- Logs contain the query name, its cost and the status, never a token or a GitHub response body.
- Every route validates the login (GitHub's login format) and the year before any GitHub request or cache key: the Wrapped page, its metadata and the share card route.
- Security headers on every response (`src/lib/security/headers.ts`, set in `next.config.ts`): a Content-Security-Policy, `frame-ancestors 'none'` and `X-Frame-Options`, `nosniff`, a referrer policy, a permissions policy and, in production, HSTS. The policy has no nonce, because a nonce makes every page render at request time and turns off prerendering. Scripts therefore keep `'unsafe-inline'`, which Next's inline bootstrap needs; the app loads no third-party script and renders GitHub data only as text.
- No cookie (NFR-02): next-intl's locale cookie is off (`localeCookie: false`). The locale comes from the URL, and `/` picks it from the browser's languages.

## 6. Errors

| Case                             | Behavior                                                                                                                             |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Unknown user or invalid login    | 404 page with a link back to the landing (login checked before any query)                                                            |
| Organization                     | "Organizations are not supported" page                                                                                               |
| Invalid year                     | Redirect, keeping the locale: future or garbage to the current year, before 2008 or before the account creation to the creation year |
| Server token rate limited        | "Try again later" page, with the reset time                                                                                          |
| Server token missing or rejected | Error page; logged as `unauthorized`                                                                                                 |
| GitHub API error                 | Error page with a retry link; the error is logged without the token                                                                  |
