# ADR-0014: Name "Git Wrapped", domain gitwrapped.link

- Status: Accepted
- Date: 2026-12-07
- Discussion: #47

## Context

The app needs a public name and a domain before launch. Neither the name nor the look may suggest an official GitHub or Spotify product.

- The [Git trademark policy](https://git-scm.com/about/trademark) forbids using "Git" as a syllable of a new word or in a portmanteau (its example is "Gitpedia") to name a third-party product. GitHub and GitLab are licensed exceptions. Permission can be asked at trademark@sfconservancy.org.
- Other services already do the same thing under close names: [gitwrapped.site](https://gitwrapped.site/) is also called "Git Wrapped", and [git-wrapped.com](https://git-wrapped.com/) calls itself "GitHub Wrapped".

## Decision

- The public name is **Git Wrapped** and production is **https://gitwrapped.link**.
- The project says it is not affiliated with GitHub (README and the "about" text of the site), and uses no GitHub or Spotify logo, typeface or artwork ([design.md](../design.md)).
- We accept the trademark and confusion risks for a free, open-source project. We have not asked for permission.

## Consequences

- The name may be challenged under the Git trademark policy. We would then rename: a new domain with a permanent redirect from this one, and new texts, link previews and repository name.
- The name does not set us apart in search results; the domain and the share cards have to.
- Selling merchandise with the name is out of the question (the policy forbids it).

## Alternatives considered

- **Another name now** (for example "Dev Wrapped", the first idea, not checked): the cheapest moment to change, but a new domain and a new setup, for a risk we judge low.
- **A `vercel.app` address at first:** production runs on the VPS ([ADR-0012](0012-vps-production-vercel-previews.md)), and links shared early would break at the change of domain.
