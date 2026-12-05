# ADR-0008: pnpm supply-chain hardening

- Status: Accepted
- Date: 2026-12-05

## Context

The app handles GitHub tokens. Compromised npm releases are usually detected and removed within days.

## Decision

pnpm with, in `pnpm-workspace.yaml`:

- `minimumReleaseAge: 4320` (3 days): versions published more recently are refused;
- `trustPolicy: no-downgrade`: refuse a version whose publishing trust level dropped;
- `blockExoticSubdeps`: no git or tarball dependencies in the tree;
- build scripts blocked unless reviewed.

Dependabot uses the same 3-day cooldown. CI runs `pnpm audit --prod`.

## Consequences

- A brand-new release cannot be installed for 3 days, even when we want it (this happened with Biome 2.6.10, next-intl 4.16.3 and motion 15 at setup): use the previous version.
- An urgent security fix can be allowed with `minimumReleaseAgeExclude`, in a reviewed PR.
- `package.json`, the lockfile and `pnpm-workspace.yaml` are code-owned.

## Alternatives considered

- **No delay**: faster updates, more exposure to compromised releases.
