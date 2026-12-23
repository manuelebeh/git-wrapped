# ADR-0017: Head to head in the scope of v1

- Status: Accepted
- Date: 2026-12-21 (recorded on 2026-12-23)
- Discussion: #96

## Context

The product scope left out "Comparing two users". #96 then added a page that does it, `/vs/{left}/{right}`, without changing the scope.

## Decision

Comparing two users is part of v1, within these limits:

- the current year only (in January, the year that just ended);
- four counted rounds, defined in [stats §9](../stats.md#9-head-to-head);
- public data, read with the server token through the same cached query as a Wrapped. Nothing is stored ([ADR-0005](0005-no-database.md)).

Rankings and leaderboards stay out of scope.

## Consequences

- A head to head reads two Wrappeds, so an uncached one spends up to twice the star history requests of one Wrapped, the first limit to run out ([architecture §5](../architecture.md#cost-and-capacity)). It does not read the commit sample.
- Duel pages are not indexed by search engines: any pair of logins makes a page.
- The duel has its own card and its own version number (`VS_CARD_VERSION`).

## Alternatives considered

- **Keep it out of scope**, as first planned: the page was reviewed and merged in #96.
