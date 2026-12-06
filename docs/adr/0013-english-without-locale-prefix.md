# ADR-0013: English without a locale prefix

- Status: Accepted
- Date: 2026-12-06

## Context

[ADR-0006](0006-i18n-next-intl.md) put the locale in every URL (`/en/…`, `/fr/…`) and sent `/` to the browser's language. That leaves the main language with a longer URL, makes `/` a redirect instead of a page, and gives search engines no neutral `x-default`. The locale must still be in the URL (shared links open in the sender's language) and there is still no cookie (NFR-02).

## Decision

next-intl with `localePrefix: "as-needed"`: the default locale (English) has no prefix, the others do.

| URL                       | Result                               |
| ------------------------- | ------------------------------------ |
| `/`, `/octocat/2025`      | English                              |
| `/fr`, `/fr/octocat/2025` | French                               |
| `/en`, `/en/octocat/2025` | Redirect (307) to the unprefixed URL |
| `/de/…`                   | 404                                  |

- `localeDetection: false`: no `Accept-Language` redirect, so `/` is always English. Without a cookie, a detection redirect could never be undone.
- The `[locale]` folder stays: the proxy rewrites unprefixed URLs to `/en/…`, and the locale is still read with `next/root-params`.
- Every page sets `canonical`, one `alternate` per locale (itself included) and `x-default` (the English URL) through `localizedAlternates` (`src/i18n/seo.ts`). `/sitemap.xml` lists the landing in each locale with the same alternates; Wrapped pages stay `noindex` and out of it.
- Public URLs are built with `localizedPath` (`src/i18n/seo.ts`) or next-intl's `Link` / `redirect`, never by hand. The share card route keeps its explicit locale: `/api/og/{locale}/…`.

## Consequences

- One canonical URL per page and language; `/en/*` never answers 200.
- Links already shared as `/en/…` keep working through the redirect.
- A French visitor who opens `/` gets English and needs a language switcher to change (not built yet, see docs/design.md for the look).
- Adding a locale is a messages file and an entry in `src/i18n/routing.ts`; it gets a prefix.

## Alternatives considered

- **Prefix on every locale (ADR-0006)**: symmetric and simple, but `/` has no content and no `x-default`.
- **Browser detection on `/`**: friendlier for French visitors, but `/` would have two answers and the choice could not be remembered without a cookie.
- **Subdomain or country domain**: more infrastructure for two languages.
