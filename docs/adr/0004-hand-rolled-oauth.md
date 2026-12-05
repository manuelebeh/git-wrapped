# ADR-0004: Hand-rolled OAuth flow and stateless encrypted session

- Status: Superseded by [ADR-0011](0011-no-sign-in-in-v1.md)
- Date: 2026-12-05

## Context

We need one provider (GitHub), one scope (`read:user`), no database and no user accounts: get a token, use it while the user looks at their Wrapped, forget it. State of the libraries in December 2026:

- **Auth.js v5** (`next-auth`) has stayed in beta (`5.0.0-beta.32`, July 2026); the project is maintained by the Better Auth team for security fixes only, and a fail-open vulnerability affected the v5 beta in July 2026.
- **Better Auth** is active and recommended for new projects, but built for users, accounts and multiple providers; its docs disagree on whether `user:email` can be dropped, and its database-free mode is less documented.
- **Arctic** was deprecated in July 2026.

GitHub supports PKCE (`S256`) and `state` on the web flow.

## Decision

Implement the OAuth web flow ourselves in three route handlers (`/api/auth/login`, `/callback`, `/logout`), with `state` and PKCE. The session is a JWE cookie encrypted with `jose` (`httpOnly`, `Secure`, `SameSite=Lax`) holding the login, the access token and the expiry, with an 8-hour lifetime and no refresh. Logout revokes the token on GitHub.

## Consequences

- About 150 lines that we own: they are code-owned and need tests for `state` and PKCE checks.
- No refresh logic: the 8-hour lifetime matches GitHub's expiring tokens; the user signs in again after that.
- The token never reaches the client; revocation before expiry is not possible without a store, which is acceptable for an 8-hour, read-only token.
- If we ever add a database or user accounts, revisit this in favor of Better Auth.

## Alternatives considered

- **Auth.js v5 beta**: frozen beta in maintenance mode, recent beta-only vulnerability.
- **Better Auth**: right choice with a database and accounts; too much for one provider and one scope today.
- **Arctic**: deprecated.
