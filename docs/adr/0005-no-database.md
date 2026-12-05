# ADR-0005: No database, no stored user data

- Status: Accepted
- Date: 2026-12-05

## Context

A Wrapped is computed from GitHub on demand. Storing data would bring privacy obligations (GDPR), security risk and operating costs, for features that are not in v1 (history, leaderboards, global stats).

## Decision

No database. No user state at all (no session either since [ADR-0011](0011-no-sign-in-in-v1.md)). Public results are kept in the Next.js cache, which can be evicted at any time.

## Consequences

- Nothing to secure, back up or delete on request; the privacy policy stays short.
- Public Wrappeds are recomputed after cache eviction: the cost is bounded by the rate limit budget (NFR-04).
- Features that need storage (leaderboards, permanent links with private data, analytics per user) need a new decision.

## Alternatives considered

- **Redis cache (Upstash)**: more durable shared cache; can be added later if the Next.js cache is not enough, still without user data.
- **Database of generated Wrappeds**: enables permanent links and global stats, at the cost of storing user data.
