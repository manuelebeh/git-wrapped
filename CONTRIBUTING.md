# Contributing

Thanks for your interest in Git Wrapped! Issues and pull requests are welcome.

## Before you start

Every issue starts from a form: **Bug**, **Feature**, **Copy** (wording, translations, personas), **Task**, **Spike**, **Decision** or **Docs**. Each one ends with a Definition of Done that is checked before closing.

- **Features**: open an issue first to discuss the idea before writing code.
- **Looking for something to do?** Pick an issue labeled [`good first issue`](../../labels/good%20first%20issue) or [`help wanted`](../../labels/help%20wanted).
- **Security issues**: do **not** open a public issue, see [SECURITY.md](SECURITY.md).

Labels follow `type:`, `area:`, `priority:` (P0 to P2), `severity:` (S0 to S3) and `status:`. They are defined in [`.github/labels.json`](.github/labels.json), and the Area, Priority and Severity answers of the forms are applied automatically.

## Setup

Requirements: Node.js 24 (see `.node-version`) and pnpm (the version is pinned in `package.json`, `corepack enable` picks it up).

```bash
pnpm install
cp .env.example .env.local   # fill in the values you need
pnpm dev
```

`GITHUB_TOKEN` is a [fine-grained token](https://github.com/settings/personal-access-tokens/new) with no permission: it only reads public data.

`pnpm install` also installs git hooks ([lefthook](https://lefthook.dev/)): Biome fixes staged files before each commit, and commitlint checks the commit message.

Dependencies published less than 3 days ago are refused (`minimumReleaseAge` in `pnpm-workspace.yaml`). If an install fails for that reason, use the previous version.

### Test fixtures

The stats tests use anonymized GitHub responses in `src/lib/github/__fixtures__/`. To record them again (for example after a query change), with the server token in your environment:

```sh
FIXTURE_LOGIN=your-login \
FIXTURE_YEARS=active-year:2025,current-year:2026,quiet-year:2022,empty-year:2020 \
pnpm fixtures:record
```

Use your own account, or one whose owner agreed, and a token with no permission: fixtures must only contain public data. Logins, names, avatars and repository names are replaced. Review the diff before committing.

## Workflow

1. Fork the repo and create a branch from `main` (`feat/heatmap-slide`, `fix/streak-timezone`…).
2. Make your change, with tests when you touch logic (`src/lib/stats`, `src/lib/persona.ts`…).
3. Make sure everything passes, as in CI:

   ```bash
   pnpm check       # Biome, typecheck, tests and build
   pnpm lint:fix    # auto-fix lint and format issues
   ```

4. Open a pull request against `main` and describe what changes and why. Add a screenshot or a short video for visual changes.

Merging into `main` deploys to production once CI passes. How it works and how to roll back: [docs/architecture.md §7](docs/architecture.md#7-deployment).

## Conventions

- **Commits and PR titles** follow [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): subject`, e.g. `feat(story): add languages slide`. The scope is optional; allowed types and scopes are in [`commitlint.config.mjs`](commitlint.config.mjs).
- **Code style** is enforced by [Biome](https://biomejs.dev/) (lint + format). Install the Biome extension in your editor.
- **Docs**: [`docs/stats.md`](docs/stats.md) defines every number; a change to a stat or a persona rule updates it in the same PR. A new architecture decision gets an [ADR](docs/adr/README.md).
- **Translations**: every user-facing string goes in `src/messages/` and must exist in **every** locale file (`en`, `fr`, `de`, `es`, `it`, `pt-BR`), with the same `{arguments}` and `<tags>` as English; `src/messages/messages.test.ts` checks it. A new language is a messages file and an entry in `src/i18n/routing.ts`.
- **Secrets**: the server token never reaches the client, a log or a cache key.

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
