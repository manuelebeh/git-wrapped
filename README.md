# Git Wrapped

Your year in code, Spotify Wrapped–style, built from GitHub activity.

One URL per Wrapped: `/{username}/{year}` in English, `/fr/{username}/{year}` in French, built from public GitHub data with a server token and cached. No sign-in: private activity is counted when the user enables "Include private contributions on my profile" on GitHub.

## Stack

Next.js 16 (App Router, Cache Components) · Tailwind 4 · next-intl (fr/en) · Motion · Biome · Vitest · pnpm · Docker on a VPS · Vercel previews

## Documentation

Product scope, stat definitions, architecture and decision records are in [`docs/`](docs/README.md).

## Getting started

```bash
cp .env.example .env.local   # add a GitHub token
pnpm install
pnpm dev
```

Scripts: `pnpm dev` · `pnpm build` · `pnpm check` (everything CI runs) · `pnpm lint` (Biome) · `pnpm lint:fix` · `pnpm format` · `pnpm typecheck` · `pnpm test`

## Structure

```
src/
  proxy.ts                          locale routing: unprefixed English, /en redirect (next-intl)
  i18n/                             routing, request config, navigation helpers
  messages/{fr,en}.json             translations
  app/
    [locale]/layout.tsx             root layout
    [locale]/page.tsx               landing (username and year)
    [locale]/[username]/[year]/     the Wrapped
    api/og/[username]/[year]/       share card image
  lib/
    github/                         GraphQL client, queries, data fetching
    stats/                          raw data → WrappedStats (pure, tested)
    persona.ts                      persona rules
    year.ts                         year helpers
  components/story/                 story engine + one component per slide
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Security issues: see [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE)
