# ADR-0003: GitHub OAuth App with the `read:user` scope only

- Status: Superseded by [ADR-0011](0011-no-sign-in-in-v1.md)
- Date: 2026-12-05

## Context

To count private activity we need the user's token. On OAuth Apps, the `repo` scope gives read **and write** access to all repositories, which many developers will refuse, and which we do not need. GitHub documents that contributions in private repositories are included in `contributionsCollection` with the `read:user` scope.

## Decision

The OAuth App asks for `read:user` only. Nothing that needs more is built without a new decision.

## Consequences

- Sign-in asks for profile read access only: easier to trust and to accept.
- Some private details may be unavailable with this scope (commit history for the hour profile, languages of private repositories): to be checked in the data spike ([stats OQ-05](../stats.md#7-open-questions)). Stats degrade gracefully when a source is missing.
- Starting January 5, 2027, new OAuth Apps only get expiring tokens (8 hours, with a refresh token): see [ADR-0004](0004-hand-rolled-oauth.md).

## Alternatives considered

- **`repo` scope**: full detail, but write access to every repository.
- **GitHub App with read-only permissions**: fine-grained, but user tokens only cover repositories where the app is installed, which makes the sign-in flow heavier for a one-shot use.
