# Architecture

How the app is built: routes, modules, how data flows, and what must never leak. Decisions behind it are in [adr/](adr/README.md).

## 1. Stack

Next.js 16 App Router with Cache Components and partial prerendering ([ADR-0001](adr/0001-nextjs-cache-components.md)), TypeScript 7, Tailwind 4, next-intl ([ADR-0006](adr/0006-i18n-next-intl.md)), Motion for animations, three.js for the 3D scenes ([ADR-0016](adr/0016-3d-scenes-three-js.md)), `next/og` for the share image, Vitest, Biome ([ADR-0007](adr/0007-biome.md)), pnpm ([ADR-0008](adr/0008-pnpm-supply-chain.md)). Production on a VPS, pull request previews on Vercel ([ADR-0012](adr/0012-vps-production-vercel-previews.md)). No database ([ADR-0005](adr/0005-no-database.md)) and no sign-in ([ADR-0011](adr/0011-no-sign-in-in-v1.md)).

## 2. Routes

| Route                                         | Role                                                                                                                                                                                                                               |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/proxy.ts`                                | Locale routing: unprefixed English rewrite, `/en/…` redirect (next-intl, ADR-0013)                                                                                                                                                 |
| `/[locale]` (`/`, `/fr`, `/de`…)              | Landing: username and year, head to head form, how to include private contributions                                                                                                                                                |
| `/[locale]/[username]/[year]`                 | The Wrapped (`/octocat/2025`, `/fr/octocat/2025`)                                                                                                                                                                                  |
| `/[locale]/vs/[left]/[right]`                 | Head to head: the current year of two users ([ADR-0017](adr/0017-head-to-head-in-scope.md))                                                                                                                                        |
| `/api/og/[locale]/[username]/[year]/[format]` | Share card image (PNG): `story` 1080 × 1920 to download, `?card=` picking one of its three cards, and `link` 1200 × 630 for link previews; `?hue=` picks the background, any other query string is redirected to the canonical one |
| `/api/og/[locale]/vs/[left]/[right]/[format]` | Head to head card (PNG): `story`, `square`, `wide` and `link`; `?hue=` picks the colour, any other query string is redirected to the canonical one                                                                                 |
| `/api/account/[username]`                     | `{ firstYear }`: the first year the landing form offers for a login (GitHub account creation year), from a light cached query; 404 for an unknown login                                                                            |

## 3. Modules

```
src/lib/github/      GraphQL client, queries, fetching (server only)
src/lib/stats/       raw GitHub data → WrappedStats: pure functions, unit tested
src/lib/persona.ts   persona rules (stats §6)
src/components/story/  story engine (client) and one component per slide
src/components/persona/  persona names, keys and pop shapes, shared by the slide and the card
src/components/card/   share cards (Wrapped and head to head): content, layout for next/og, static fonts
src/components/replay/  recap after the story, as a bento
src/components/vs/     head to head page
src/components/intro/  opening sequence and the edge lens (WebGL)
src/components/three/  3D scenes, loaded in their own chunk
src/lib/sound/         score and cues, synthesised in the browser
```

Rules:

- `lib/github` imports `server-only`: it can never end up in the client bundle, and neither can the server token.
- API calls go through `githubGraphQL()` or `githubREST()` (`lib/github/client.ts`), except `loadTrophies()` in `lib/github/load-wrapped.ts`, which fetches the user's public GitHub profile HTML to parse achievements (S-25). `client.ts` throws typed errors (`lib/github/errors.ts`): not found, rate limited (with the reset time), unauthorized (server token missing or rejected), API error (network, timeout after 15 s, HTTP or GraphQL error). Pages turn them into the cases of §6. No automatic retry.
- `lib/stats` and `persona.ts` are pure: no fetch, no clock, no time zone of the machine. Everything they need is passed in, so they are tested with fixtures.
- A Wrapped's link preview comes from `generateMetadata` on its page: title, description, `og:image` and `twitter:image` (the `link` card), canonical and language alternates. Link preview bots get it in the head (Next's blocking metadata for bots). Absolute URLs use `siteUrl()` (`src/lib/site.ts`): `SITE_URL`, else the Vercel deployment's address, else localhost.
- The share card is drawn by `next/og` (Satori): flexbox and inline styles only, no CSS variables (colours come from `COLOURS` in `src/lib/design/chapters.ts`), only SVG elements inside `<svg>` (the persona shapes are unfolded first), and static fonts: Satori cannot read the variable Mona Sans of the story, so the card ships static instances of it (OFL at `src/fonts/OFL.txt`, files in `src/components/card/fonts/`).
- Slides receive a `WrappedStats` object (`src/lib/stats/types.ts`): plain, serializable data, already computed on the server.

## 4. Data flow

```
request /fr/octocat/2025   (English: /octocat/2025, rewritten to /en/octocat/2025 by the proxy)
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
- Security headers on every response (`src/lib/security/headers.ts`, set in `next.config.ts`): a Content-Security-Policy, `frame-ancestors 'none'` and `X-Frame-Options`, `nosniff`, a referrer policy, a permissions policy and, in production, HSTS. The policy has no nonce, because a nonce makes every page render at request time and turns off prerendering. Script tags therefore keep `'unsafe-inline'`, which Next's inline bootstrap and streamed page data need. Next's experimental Subresource Integrity was tried (#58): it hashes only the external script files, so without `'unsafe-inline'` the inline scripts are blocked and the page never hydrates. What the policy does block: inline event handlers (`script-src-attr 'none'`, the usual way an injected tag runs code), plugins, `<base>`, framing and other origins. The only third-party script is Cloudflare's Web Analytics beacon ([ADR-0015](adr/0015-cloudflare-web-analytics.md)); GitHub data is rendered only as text.
- No cookie (NFR-02): next-intl's locale cookie is off (`localeCookie: false`). The locale comes from the URL alone: English has no prefix, French is under `/fr`, `/en/…` redirects to the unprefixed URL, and `/` is always English, with no browser detection ([ADR-0013](adr/0013-english-without-locale-prefix.md)). Pages carry `canonical`, hreflang alternates and `x-default`, and `/sitemap.xml` lists the landing in each locale.
- A Wrapped whose star history is rate limited still shows, without S-18, and is cached for minutes instead of hours so the stars come back.

### Cost and capacity

Measured on the dev server from the `github.api` log events (#49), December 2026:

| Wrapped                                         | GraphQL (points) | REST (star history + events) | HTML (trophies) |
| ----------------------------------------------- | ---------------- | ---------------------------- | --------------- |
| Very active, 5 starred repos (2025)             | 3                | 20 + up to 3                 | 1               |
| Very active, 4 starred repos (2025)             | 3                | 16 + up to 3                 | 1               |
| Current year, 3 starred repos (2026)            | 3                | 6 + up to 3                  | 1               |
| Average or small, 1 starred repo (2025)         | 3                | 4 + up to 3                  | 1               |
| Empty year                                      | 2                | up to 3                      | 1               |
| Unknown login or organization                   | 2                | 0                            | 0               |
| Same Wrapped again, its cards, its link preview | 0                | 0                            | 0               |

- **GraphQL:** the main query, then the two commit sample queries, 1 point each. The empty year has no stat slide; its card reads the sample (1 point). An unknown login adds the owner check.
- **REST:** starred repositories (at most 5) × pages of star history: 2 for the current year, 4 for the year before, 6 for the one before that, none for older years (0 to 30). Plus up to 3 pages of `/users/{login}/events/public` for S-24 (recent pushes), for a total of 0 to 33 REST requests (plus 1 public profile HTML fetch in `loadTrophies()` for S-25).
- **One token per hour:** 5,000 GraphQL points is about 1,600 uncached Wrappeds. 5,000 REST requests is 250 Wrappeds at 20 requests, 166 at the worst case of 30. **The REST limit runs out first.** After that, Wrappeds keep showing without their stars until the GraphQL limit.
- **Secondary limits** (GitHub's docs): at most 100 concurrent requests and 900 REST points a minute per token. A Wrapped sends up to 30 star history requests at once, so about 3 uncached Wrappeds starting at the same moment reach the concurrency limit. The star history then fails as rate limited, and the Wrappeds show without stars.
- **Cache in production:** `"use cache"` keeps entries in the memory of each server instance. On a serverless host they are often not reused between requests (Next docs, `use cache`, runtime caching), so the measured "0 the second time" holds on one long-lived server, not necessarily on Vercel. There, each visit, card and link preview could cost a full Wrapped. `"use cache: remote"` stores the entries in the platform's shared cache instead (Vercel provides it; without a handler it falls back to memory). See the recommendation in #49 and the deploy check in #48.

## 6. Errors

| Case                             | Behavior                                                                                                                             |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Unknown user or invalid login    | 404 page with a link back to the landing (login checked before any query)                                                            |
| Organization                     | "Organizations are not supported" page                                                                                               |
| Invalid year                     | Redirect, keeping the locale: future or garbage to the current year, before 2008 or before the account creation to the creation year |
| Server token rate limited        | "Try again later" page, with the reset time                                                                                          |
| Server token missing or rejected | Error page; logged as `unauthorized`                                                                                                 |
| GitHub API error                 | Error page with a retry link; the error is logged without the token                                                                  |

## 7. Deployment

Production is `https://gitwrapped.link` on a VPS; pull requests get a Vercel preview ([ADR-0012](adr/0012-vps-production-vercel-previews.md)).

### Production

- **Image:** `Dockerfile` builds the Next.js standalone server. `SITE_URL` is a build argument, because the landing page, `robots.txt` and the sitemap are prerendered with absolute URLs. No secret goes into the image.
- **Pipeline:** `.github/workflows/deploy.yml` runs after CI passes on `main`. It pushes the image to GHCR, reaches the server over Tailscale and SSH (pinned host key) and runs `infra/deploy.sh`, which starts the image by digest and waits for its health check. If the check fails, the previous image comes back and the job stays red.
- **Server:** `/srv/apps/git-wrapped/` holds `docker-compose.yml` (copied from `infra/compose.prod.yml` on each deploy), `docker-compose.override.yml` (the deployed digest) and `.env` (`GITHUB_TOKEN`, written by hand). The shared Traefik terminates HTTPS and only accepts Cloudflare.
- **Cloudflare:** proxied records for the apex and `www`, SSL/TLS "Full (strict)", Authenticated Origin Pulls on, and a cache rule that makes `/api/og/*` eligible for cache with the origin's TTL. No HSTS (the app sends it). Web Analytics is on, with its automatic injection: the Content-Security-Policy allows its one script host ([ADR-0015](adr/0015-cloudflare-web-analytics.md)). No other feature that injects scripts (Rocket Loader, for example), which the policy would block.

Repository secrets: `SSH_PRIVATE_KEY`, `TAILSCALE_AUTHKEY` (expires: renew it when the "Connect" step fails) and `SERVER_HOST`.

First-time setup on the server, before the first deploy:

```bash
install -d -m 2775 -g srv-admins /srv/apps/git-wrapped
read -rs TOKEN   # the production token: fine-grained, no permission
(umask 027 && printf 'GITHUB_TOKEN=%s\n' "$TOKEN" > /srv/apps/git-wrapped/.env); unset TOKEN
```

Then add both hostnames to the origin certificate check and to the uptime monitoring.

### Roll back

A failed health check rolls back by itself. To undo a version that starts but misbehaves, revert the commit on `main`: CI and the deploy run again. Faster, on the server:

```bash
cd /srv/apps/git-wrapped
cp docker-compose.override.yml.previous docker-compose.override.yml
docker compose up -d --wait
```

### Previews

Vercel builds one preview per pull request; `vercel.json` turns off deployments of `main`. Previews use their own `GITHUB_TOKEN`, a fine-grained token with no permission, set in Vercel as a Secret for the Preview environment only.

- **Rate limit:** GitHub counts it per user account, not per token. A token from the account that owns the production token shares its budget. Only a token from another account separates them.
- **Access:** while the budget is shared, keep Vercel Authentication on and send a shareable link to a reviewer (the Hobby plan allows one per account). With a token from another account, the protection can be turned off.
- **Forks:** keep Git Fork Protection on. Read the code of a fork's pull request before authorizing its deployment, which can read the preview token.
