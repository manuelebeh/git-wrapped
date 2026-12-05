# ADR-0002: Two modes, one URL per Wrapped

- Status: Superseded by [ADR-0011](0011-no-sign-in-in-v1.md)
- Date: 2026-12-05

## Context

Anyone should get a Wrapped from a username, and developers with private activity should see it counted. A first design used `/{locale}/{username}/{year}` for the public mode and `/{locale}/me/{year}` for the signed-in mode, which reserves the username `me` and gives the owner a URL they cannot share.

## Decision

One URL per Wrapped: `/{locale}/{username}/{year}`.

- Anyone sees the **public** version (server token, cached).
- The owner, signed in as that username, sees the **full** version (their token, never cached across users).
- The share link and the share card always show the public version.

## Consequences

- No reserved username; the owner shares the URL they are looking at.
- The page depends on the session, so it is rendered per request; public data stays cached at the function level and the shell is prerendered.
- The owner must understand that others see less: the full version shows a "only you see private activity" note.

## Alternatives considered

- **`/me/{year}` route**: reserves a username and splits the URL in two.
- **Path that cannot be a GitHub username** (`/_me`, `/@me`): works, but still two URLs.
- **Prefix public routes** (`/u/{username}/{year}`): longer URLs for the most shared page.
