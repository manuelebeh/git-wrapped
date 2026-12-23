# Architecture decision records

One file per decision, numbered in order. A decision is never rewritten once accepted: a new record supersedes it, and the old one gets the status `Superseded by ADR-xxxx`.

A new decision starts as an issue labeled `type:decision` for the discussion, then lands here in the pull request that applies it.

| ADR                                            | Decision                                               | Status                 |
| ---------------------------------------------- | ------------------------------------------------------ | ---------------------- |
| [0001](0001-nextjs-cache-components.md)        | Next.js 16 App Router with Cache Components            | Accepted               |
| [0002](0002-two-modes-one-url.md)              | Two modes, one URL per Wrapped                         | Superseded by ADR-0011 |
| [0003](0003-read-user-scope-only.md)           | GitHub OAuth App with the `read:user` scope only       | Superseded by ADR-0011 |
| [0004](0004-hand-rolled-oauth.md)              | Hand-rolled OAuth flow and stateless encrypted session | Superseded by ADR-0011 |
| [0005](0005-no-database.md)                    | No database, no stored user data                       | Accepted               |
| [0006](0006-i18n-next-intl.md)                 | next-intl, English and French                          | Accepted               |
| [0007](0007-biome.md)                          | Biome instead of ESLint and Prettier                   | Accepted               |
| [0008](0008-pnpm-supply-chain.md)              | pnpm supply-chain hardening                            | Accepted               |
| [0009](0009-contribution-workflow.md)          | Conventional Commits, squash merges, protected `main`  | Accepted               |
| [0010](0010-typescript-7.md)                   | TypeScript 7                                           | Accepted               |
| [0011](0011-no-sign-in-in-v1.md)               | No GitHub sign-in in v1                                | Accepted               |
| [0012](0012-vps-production-vercel-previews.md) | Production on a VPS, pull request previews on Vercel   | Accepted               |
| [0013](0013-english-without-locale-prefix.md)  | English without a locale prefix                        | Accepted               |
| [0014](0014-name-and-domain.md)                | Name "Git Wrapped", domain gitwrapped.link             | Accepted               |
| [0015](0015-cloudflare-web-analytics.md)       | Cloudflare Web Analytics to follow the launch          | Accepted               |
| [0016](0016-3d-scenes-three-js.md)             | 3D scenes in three.js, loaded without delay            | Accepted               |
| [0017](0017-head-to-head-in-scope.md)          | Head to head in the scope of v1                        | Accepted               |

## Template

```markdown
# ADR-xxxx: Title

- Status: Proposed | Accepted | Superseded by ADR-xxxx
- Date: YYYY-MM-DD

## Context

What forces the choice, and the constraints.

## Decision

What we do.

## Consequences

What becomes easier, what becomes harder, what we must watch.

## Alternatives considered

Each option and why it was not chosen.
```
