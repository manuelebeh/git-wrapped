# ADR-0012: Production on a VPS, pull request previews on Vercel

- Status: Accepted
- Date: 2026-12-06
- Discussion: #48, measurements in #49

## Context

The app needs a Node.js server: Wrapped pages are rendered at request time, the share card is drawn by `next/og`, and every GitHub call uses the server token. ADR-0001 assumed Vercel for hosting; the measurements of #49 changed the picture:

- One server token allows about 166 to 250 uncached Wrappeds an hour: the REST calls for the star history are the first limit.
- `"use cache"` keeps entries in the memory of the server process. On Vercel, requests are spread over instances that do not share it, so a visit, a card or a link preview may fetch the Wrapped again. Sharing the cache there needs Vercel's Runtime Cache (`"use cache: remote"`): public GitHub data stored with a third party, and a billed service beyond the included usage.
- The free Hobby plan never bills overage, but Vercel may pause a team that exceeds its included usage (4 hours of active CPU a month, among others) for up to 30 days: a launch spike could take the site down at the worst time. The Pro plan avoids it for 20 USD a month per developer seat, plus usage.
- Reviews need to see changes for real: design by @jeanphilz, copy by both code owners. Vercel builds a preview for every pull request at no cost.
- A VPS is already available.

## Decision

- **Production runs on the VPS:** one long-running Node.js process (`next start`, `output: "standalone"`, in Docker), behind a reverse proxy with automatic HTTPS, deployed from `main` by GitHub Actions on every merge. A CDN in front (for example Cloudflare) serves static files and the share cards.
- **Pull request previews run on Vercel Hobby:** one per pull request, with their own GitHub token. Vercel does not deploy `main` to production.
- The workflow does not change (ADR-0009): feature branch, pull request, squash merge on `main`. No long-lived `dev` branch: each pull request already gets its own preview.

## Consequences

- One process serves every request, so the in-memory `"use cache"` is shared: a second visit, the cards and the link preview cost no GitHub call. No remote cache, and ADR-0005 and NFR-02 stay as they are. The cache is lost on each deploy or restart and refills from GitHub.
- No usage quota can pause the site, and the cost is fixed.
- We run the server: OS security updates (automatic), HTTPS (automatic with the proxy), restarts, disk space, uptime monitoring and alerts.
- Capacity is the VPS's CPU: pages and cards are rendered on it. The CDN and the cache headers of the cards (#55) take most of the load; a spike beyond that is slower, not paused.
- Production and previews differ (one process versus several instances, different CDN and headers). Checks that depend on the platform (cache, headers, link previews) are done on production after each deploy.
- Secrets: the production token lives only on the VPS (environment file outside the repository and the image); previews use another token stored in Vercel, so the production token never leaves the VPS (NFR-01).
- Rate limit (NFR-04): GitHub counts it per user account, not per token. Previews spend the production budget unless their token belongs to another account (corrected on 2026-12-07: this record first said that a second token was enough). While both tokens come from one account, previews stay behind Vercel Authentication.
- `SITE_URL` is set on the VPS (`src/lib/site.ts`); previews use the Vercel address of the deployment.
- To check when setting up: previews of pull requests opened by other people on the Hobby plan, and that preview URLs are not indexed.

## Alternatives considered

- **Everything on Vercel Hobby:** no server to run and previews built in, but a spike can pause the site for up to 30 days, and the cache needs the Runtime Cache.
- **Everything on Vercel Pro:** no pause, budget alerts and a hard limit, but 20 USD a month per developer seat plus usage, and still the Runtime Cache.
- **Everything on the VPS:** one platform, but no previews for design and copy reviews without building them ourselves.
- **A long-lived `dev` branch deployed as staging:** an extra merge step and its conflicts, for what pull request previews already give.
