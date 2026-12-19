# ADR-0015: Cloudflare Web Analytics to follow the launch

- Status: Accepted
- Date: 2026-12-19

## Context

After the launch we want to see whether Git Wrapped is adopted: visitors, page views, countries, where shared links come from, and the real loading times (the p75 that Lighthouse cannot give, NFR-03). [ADR-0005](0005-no-database.md) and NFR-02 said "nothing stored", which ruled out any measure.

Production sits behind Cloudflare, which already injects its Web Analytics beacon into the pages. The Content-Security-Policy blocked it on every visit (#104).

## Decision

Keep Cloudflare Web Analytics, and allow its script in the Content-Security-Policy (`script-src https://static.cloudflareinsights.com`). The beacon sends its data to `/cdn-cgi/rum` on our own domain, so `connect-src 'self'` is enough.

NFR-02 changes from "nothing stored" to "no account, no cookie, no stored Wrapped, no user profile". Only aggregated visit statistics are kept, by Cloudflare.

What Cloudflare documents about the beacon: no cookie, no `localStorage`, no fingerprinting, no tracking of a person across sites. What it does see: the address of each page, and so the GitHub username that is in it (`/fr/<login>/2025`). Those names are public GitHub names. The "About" text of the landing (six languages) says that visits are counted with Cloudflare Web Analytics and that it sets no cookie; it does not say that the page address is seen.

## Consequences

- The app is no longer free of third-party scripts. The policy allows one host, and a test fails if another one is added.
- The "About" text of the landing is changed with this record: the promise to visitors changes with the decision.
- Not measured: bounce rate and live visitors (Vercel's dashboard has them; to check on Cloudflare's).
- The automatic setup of Web Analytics stays on in the Cloudflare dashboard. If visitors from the EU must not be counted, its option "Enable, excluding visitor data in the EU" does that, at the cost of a smaller sample.
- Error tracking: none for now (see below).

## Error tracking

No error-tracking service for now. The server writes one JSON line per GitHub call (`event: github.api`, in `src/lib/github/client.ts`) with the name of the query (a fixed name such as `wrapped` or `repo`), the HTTP status, the cost, the remaining rate limit, the kind of error (`error`, a fixed value) and the duration. It holds no username and no token. The logs are read with `docker logs` on the VPS.

What this does not cover: errors outside the GitHub calls (a page that fails to render, for instance) only reach the default output of Next.js, whose content was not checked. Nothing is collected from the browser.

To reconsider if errors become hard to spot after the launch. A service would then have to send no username, no token and no request data (#54).

## Alternatives considered

- **No analytics:** keeps the old promise, but nothing tells whether the launch works.
- **Server-side counter of Wrappeds, no script:** no third party and no name, but no visitors, countries or loading times.
- **Self-hosted Umami or Plausible:** data stays with us and paths can be cleaned of usernames, but it adds a service to run on the VPS. It remains the way out if the usernames in the paths become a problem.
- **Error tracking with a third-party service (Sentry, for example):** one more service, and a risk of sending usernames or request data. Not needed for the launch.
- **Vercel Web Analytics:** production does not run on Vercel ([ADR-0012](0012-vps-production-vercel-previews.md)).
