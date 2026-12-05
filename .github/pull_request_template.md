## What and why

<!-- Short summary. Link the issue: Closes #xx -->

## Areas touched

<!-- story, ui, data, stats, auth, share, i18n, docs, ci -->

## Screenshots or recording

<!-- Required for visual changes (slides, landing, share card), mobile and desktop. Delete otherwise. -->

## Definition of Done

- [ ] PR title and commits follow Conventional Commits: `type(scope): subject`
- [ ] `pnpm lint`, `pnpm typecheck` and `pnpm test` green, `pnpm build` if config or routes change
- [ ] Verified on the preview deployment, not only locally
- [ ] Both modes checked (public and signed in) if data, stats or auth change
- [ ] Private data stays private: no shared cache, no logs, not on a public URL or the share card
- [ ] Tests for new logic in `src/lib/stats` or persona rules
- [ ] FR/EN strings, keyboard and screen reader support, `prefers-reduced-motion` respected (UI)
- [ ] New env var added to `.env.example`
- [ ] Docs updated if behavior or a decision changes

## Not verified

<!-- What you could not test (no OAuth app, no preview...). Write "nothing" if everything is verified. -->
