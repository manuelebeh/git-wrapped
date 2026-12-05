# Dev Wrapped

Your year in code, Spotify Wrapped–style, built from GitHub activity.

One URL per Wrapped: `/{locale}/{username}/{year}`.

- **Public version**: what everyone sees. Public activity, read with a server token, cached.
- **Full version**: shown only to the owner when signed in with GitHub (`read:user` scope). Fetched with their token, never cached across users.

## Stack

Next.js 16 (App Router, Cache Components) · Hand-rolled GitHub OAuth (PKCE) + encrypted cookie session (jose) · Tailwind 4 · next-intl (fr/en) · Motion · Biome · Vitest · pnpm · Vercel

## Documentation

Product scope, stat definitions, architecture and decision records are in [`docs/`](docs/README.md).

## Getting started

```bash
cp .env.example .env.local   # fill in the tokens
pnpm install
pnpm dev
```

Scripts: `pnpm dev` · `pnpm build` · `pnpm check` (everything CI runs) · `pnpm lint` (Biome) · `pnpm lint:fix` · `pnpm format` · `pnpm typecheck` · `pnpm test`

## Structure

```
src/
  proxy.ts                          locale detection / redirect (next-intl)
  i18n/                             routing, request config, navigation helpers
  messages/{fr,en}.json             translations
  app/
    [locale]/layout.tsx             root layout
    [locale]/page.tsx               landing (username input + sign in)
    [locale]/[username]/[year]/     Wrapped (public, or full for the signed-in owner)
    api/auth/{login,callback,logout}/  GitHub OAuth
    api/og/[username]/[year]/       share card image
  lib/
    auth/                           OAuth flow + stateless session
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
