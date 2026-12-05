# ADR-0009: Conventional Commits, squash merges, protected `main`

- Status: Accepted
- Date: 2026-12-05

## Context

A small team and outside contributors work on the same repository. History should be readable and every change reviewed and tested.

## Decision

- Commits and pull request titles follow Conventional Commits (`type(scope): subject`), checked by commitlint in a lefthook hook and in CI. Scopes are the areas of the project.
- `main` is protected by a ruleset: pull request required, 1 approval, last pusher cannot approve, code owner review on sensitive paths (`.github/CODEOWNERS`), CI `check` green, branch up to date, resolved conversations, linear history, no force push or deletion. Admins can bypass only through a pull request.
- Squash merge only, using the pull request title and body; auto-merge allowed; branches deleted after merge.
- Actions are pinned to commit SHAs (required in the repository settings).

## Consequences

- One commit per pull request on `main`, with a valid Conventional Commits title: a changelog can be generated later.
- Nobody pushes directly to `main`, including admins; urgent fixes still go through a pull request.
- Sensitive paths need a review from a code owner.

## Alternatives considered

- **Merge commits or rebase merges**: noisier history.
- **Admin bypass always allowed**: makes the rules optional for admins.
