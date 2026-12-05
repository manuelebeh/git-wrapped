# ADR-0011: No GitHub sign-in in v1

- Status: Accepted
- Date: 2026-12-05
- Supersedes: [ADR-0002](0002-two-modes-one-url.md), [ADR-0003](0003-read-user-scope-only.md), [ADR-0004](0004-hand-rolled-oauth.md)
- Discussion: #14, evidence in the data spike #5

## Context

Sign-in with the `read:user` scope was planned so that developers would see their private activity counted (ADR-0002 to ADR-0004). The data spike measured what such a token returns:

- When the profile **shows** private contributions, the owner gets the calendar total and the private count, exactly what any visitor already sees, and no private repository, language or commit history.
- When the profile **hides** private contributions, a `read:user` token returns **no private activity at all**, even to the owner.

So sign-in with `read:user` never adds anything that the profile setting "Include private contributions on my profile" does not already make public, while it brings the most sensitive code of the project: OAuth flow, session cookie, user tokens. Getting private details would need the `repo` scope (read and write access to every repository) or a GitHub App installed on the user's repositories.

## Decision

No sign-in in v1. A Wrapped is built from public data with a server token, on a single URL `/{locale}/{username}/{year}`, and cached.

To have private activity counted, users enable "Include private contributions on my profile" in their GitHub settings: the landing and the Wrapped explain how. Private activity then appears in the total, the calendar and the rhythm stats, never in the detailed breakdown, repositories, languages or hours.

## Consequences

- No user tokens, no session, no OAuth App in production: the attack surface is the server token only.
- One mode, fully cacheable: simpler code and pages, and the share link shows exactly what the user saw.
- The "Sign-in" phase is removed. The auth stubs, routes and environment variables are deleted.
- Users who do not want to show private counts publicly cannot include them.
- If users ask for private details after launch, evaluate a GitHub App with read-only repository permissions (needs a new spike), or a temporary use of the profile setting.

## Alternatives considered

- **Keep sign-in with `read:user`** (ADR-0003): measured to bring nothing beyond the profile setting.
- **`repo` scope**: full private details, but write access to every repository.
- **GitHub App with read-only permissions**: possibly private details, but the user must install it on their repositories and organizations; unverified, heavy for a one-shot use.
