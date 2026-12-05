# Architecture

How the app is built: routes, modules, how data flows, and where the privacy boundary is. Decisions behind it are in [adr/](adr/README.md).

## 1. Stack

Next.js 16 App Router with Cache Components and partial prerendering ([ADR-0001](adr/0001-nextjs-cache-components.md)), TypeScript 7, Tailwind 4, next-intl ([ADR-0006](adr/0006-i18n-next-intl.md)), Motion for animations, `next/og` for the share image, Vitest, Biome ([ADR-0007](adr/0007-biome.md)), pnpm ([ADR-0008](adr/0008-pnpm-supply-chain.md)). Deployed on Vercel. No database ([ADR-0005](adr/0005-no-database.md)).

## 2. Routes

| Route                                     | Role                                                                                                             |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `src/proxy.ts`                            | Locale detection and redirect (next-intl)                                                                        |
| `/[locale]`                               | Landing: username and year, sign-in button                                                                       |
| `/[locale]/[username]/[year]`             | The Wrapped: public version, or full version for the signed-in owner ([ADR-0002](adr/0002-two-modes-one-url.md)) |
| `/api/auth/login`, `/callback`, `/logout` | GitHub OAuth flow ([ADR-0004](adr/0004-hand-rolled-oauth.md))                                                    |
| `/api/og/[username]/[year]`               | Share card image, public data only                                                                               |

## 3. Modules

```
src/lib/github/   GraphQL client, queries, fetching (server only)
src/lib/stats/    raw GitHub data → WrappedStats: pure functions, unit tested
src/lib/persona.ts  persona rules (stats §6)
src/lib/auth/     OAuth flow and session (server only)
src/components/story/  story engine (client) and one component per slide
```

Rules:

- `lib/github` and `lib/auth` import `server-only`: they can never end up in the client bundle.
- `lib/stats` and `persona.ts` are pure: no fetch, no clock, no time zone of the machine. Everything they need is passed in, so they are tested with fixtures.
- Slides receive a `WrappedStats` object (`src/lib/stats/types.ts`): plain, serializable data, already computed on the server.

## 4. Data flow

```
request /fr/octocat/2025
  └─ page (server)
       ├─ getSession()  → signed in as "octocat"?
       │    ├─ yes → fetchViewerWrapped(token, 2025)   no cache
       │    └─ no  → fetchPublicWrapped("octocat", 2025)   "use cache", keyed by username + year
       ├─ computeStats(raw) → pickPersona(stats)
       └─ <Story stats={…}/> (client) streams in, behind the loading screen
```

## 5. Cache and privacy boundary

This is the most important rule of the codebase (NFR-01):

- **Public data** (server token) is cached with `"use cache"` and `cacheLife` (a few hours), keyed by username and year. The share card and the share link only ever use this data.
- **Private data** (owner's token) is fetched on each request, never passed to a cached function, never logged, and only rendered for the owner. A cached function must never receive a token or return private data: review any `"use cache"` change with this in mind.
- The session is checked on the server; the owner sees the full version only when `session.login` equals the username in the URL (case-insensitive).

## 6. Sign-in

GitHub OAuth App, scope `read:user` ([ADR-0003](adr/0003-read-user-scope-only.md)), hand-rolled flow ([ADR-0004](adr/0004-hand-rolled-oauth.md)):

1. `/api/auth/login`: generates `state` and a PKCE verifier (S256), stores them in a short-lived httpOnly cookie, redirects to GitHub.
2. `/api/auth/callback`: checks `state`, exchanges the code with the verifier, reads `/user`, creates the session, redirects to `/{locale}/{login}/{year}`.
3. Session: an encrypted cookie (JWE via `jose`), `httpOnly`, `Secure`, `SameSite=Lax`, holding `login`, the access token and the expiry. Lifetime 8 hours, the lifetime of GitHub's expiring tokens: no refresh, the user signs in again.
4. `/api/auth/logout`: revokes the token on GitHub, deletes the cookie.

## 7. Errors

| Case                           | Behavior                                                                           |
| ------------------------------ | ---------------------------------------------------------------------------------- |
| Unknown user                   | 404 page with a link back to the landing                                           |
| Invalid year                   | Redirect to the closest valid year                                                 |
| Server token rate limited      | "Try again later" page, with the reset time                                        |
| Owner token expired or revoked | Sign out and show the public version with a "sign in again" prompt                 |
| GitHub API error               | Error page with a retry button; the error is logged without tokens or private data |
