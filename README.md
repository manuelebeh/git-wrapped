# Git Wrapped

[![CI](https://github.com/manuelebeh/git-wrapped/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/manuelebeh/git-wrapped/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-7cf29a)](LICENSE)
[![Next.js 16](https://img.shields.io/badge/Next.js-16-141414?logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-7-3178c6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-ffc861)](https://www.conventionalcommits.org/)

**Your year on GitHub, told as a short animated story.**

Type a GitHub username, pick a year, and Git Wrapped plays back that year in code: contributions, busiest month, longest streak, daily rhythm, top languages and repositories, then a developer persona and a card to share. No sign-in, nothing stored.

![The Git Wrapped landing page: the title, a username and year form, and floating 3D shapes on a night-blue sky](docs/assets/landing.jpg)

## Features

- **A story, not a dashboard.** Up to 14 full-screen slides with counts, a contribution heatmap and charts, playing like a social story: tap to move, hold to pause, keyboard and screen reader support, `prefers-reduced-motion` respected.
- **A developer persona.** One of 13 personas (night owl, marathoner, polyglot…), each chosen by an explicit rule and explained with the user's own number ([stats §6](docs/stats.md)).
- **Made to share.** One stable URL per Wrapped (`/octocat/2025`), a link preview card and a story-sized image to download.
- **Private by design.** Public GitHub data only, read on the server with a token that has no permission. No account, no database, no cookie; visits are counted with Cloudflare Web Analytics, which sets no cookie ([ADR-0005](docs/adr/0005-no-database.md), [ADR-0011](docs/adr/0011-no-sign-in-in-v1.md), [ADR-0015](docs/adr/0015-cloudflare-web-analytics.md)). Private activity counts when the user shows it on their GitHub profile.
- **Six languages.** English, French, German, Spanish, Italian and Brazilian Portuguese, each with its own URL ([ADR-0013](docs/adr/0013-english-without-locale-prefix.md)).

| Language           | URL                        |
| ------------------ | -------------------------- |
| English            | `/{username}/{year}`       |
| Français           | `/fr/{username}/{year}`    |
| Deutsch            | `/de/{username}/{year}`    |
| Español            | `/es/{username}/{year}`    |
| Italiano           | `/it/{username}/{year}`    |
| Português (Brasil) | `/pt-BR/{username}/{year}` |

## How it works

1. The landing sends the visitor to `/{username}/{year}`.
2. The server reads the user's public activity from the GitHub GraphQL API with its own token, and caches the answer for a few hours.
3. Pure functions in `src/lib/stats` turn the raw data into every number of the story; each one is defined in [`docs/stats.md`](docs/stats.md).
4. The story plays in the browser; the share cards are drawn on the server as PNG images.

Details: [architecture](docs/architecture.md), [design](docs/design.md), [product scope](docs/product.md).

## Tech stack

| Area      | Choice                                                                                                           |
| --------- | ---------------------------------------------------------------------------------------------------------------- |
| Framework | [Next.js 16](https://nextjs.org/) (App Router, Cache Components), React 19, TypeScript 7                         |
| Styling   | [Tailwind CSS 4](https://tailwindcss.com/), design tokens in `src/app/globals.css`                               |
| Motion    | [Motion](https://motion.dev/)                                                                                    |
| i18n      | [next-intl](https://next-intl.dev/)                                                                              |
| Quality   | [Biome](https://biomejs.dev/), [Vitest](https://vitest.dev/), commitlint, lefthook                               |
| Hosting   | Docker on a VPS in production, Vercel for previews ([ADR-0012](docs/adr/0012-vps-production-vercel-previews.md)) |

## Getting started

Requirements: Node.js 24 (see `.node-version`) and pnpm (`corepack enable` picks the pinned version).

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Then open <http://localhost:3000>.

| Variable       | Required | Description                                                                                                                  |
| -------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `GITHUB_TOKEN` | Yes      | A [fine-grained token](https://github.com/settings/personal-access-tokens/new) with no permission: it only reads public data |
| `SITE_URL`     | No       | Public origin for link previews; defaults to the Vercel address, or `http://localhost:3000`                                  |

### Scripts

| Command          | What it does                                    |
| ---------------- | ----------------------------------------------- |
| `pnpm dev`       | Development server                              |
| `pnpm build`     | Production build                                |
| `pnpm start`     | Serve the production build                      |
| `pnpm test`      | Unit tests (Vitest)                             |
| `pnpm typecheck` | Route types and TypeScript                      |
| `pnpm lint`      | Lint and format check (Biome); `lint:fix` fixes |
| `pnpm check`     | Everything CI runs: Biome, types, tests, build  |

## Project structure

```
src/
  app/
    [locale]/page.tsx                      landing
    [locale]/[username]/[year]/            the Wrapped
    [locale]/vs/[left]/[right]/            head to head comparison
    api/account/[username]/                account creation year lookup
    api/og/[locale]/[username]/[year]/     share card images
    api/og/[locale]/vs/                    head to head share card images
  components/
    landing/                               form, head to head form, language menu
    story/                                 story engine and one file per slide
    replay/                                recap bento after the story
    vs/                                    head to head page and share panel
    intro/                                 opening sequence and edge lens
    three/                                 3D scenes, loaded in their own chunk
    card/                                  share cards
    persona/                               persona reveal and shapes
  lib/
    github/                                GraphQL/REST client, queries, fetching
    stats/                                 raw data → WrappedStats (pure, tested)
    sound/                                 synthesised score and cues
    persona.ts                             persona rules
  i18n/                                    routing, request config, SEO helpers
  messages/{locale}.json                   translations, one file per language
  proxy.ts                                 locale routing
docs/                                      product, stats, design, architecture, ADRs
```

## Contributing

Issues and pull requests are welcome: start with [CONTRIBUTING.md](CONTRIBUTING.md). Commits follow [Conventional Commits](https://www.conventionalcommits.org/), and every translation must exist in all six message files (checked by `src/messages/messages.test.ts`).

To report a vulnerability, see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). Git Wrapped is not affiliated with GitHub.
