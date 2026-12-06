# ADR-0006: next-intl, English and French

- Status: Accepted. The URL scheme (a prefix on every locale, detection on `/`) is superseded by [ADR-0013](0013-english-without-locale-prefix.md); the rest stands.
- Date: 2026-12-05

## Context

The audience is international, and the team is French-speaking. Locales must be in the URL so shared links open in the sender's language.

## Decision

next-intl with locale-prefixed routes (`/en/…`, `/fr/…`), English as default, locale detection in `src/proxy.ts`, messages in `src/messages/{en,fr}.json`, and the locale read with `next/root-params` (compatible with Cache Components).

## Consequences

- Every user-facing string exists in both files (checked in review; a CI check can come later).
- Numbers and dates are formatted per locale.
- Adding a locale is a messages file and an entry in `src/i18n/routing.ts`.

## Alternatives considered

- **Hand-written dictionaries** (Next.js guide): no ICU plurals or formatting helpers.
- **English only**: simpler, but the team and the first users are French-speaking.
