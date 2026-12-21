## What and why

<!-- Short summary. Link the issue: Closes #xx -->

## Areas touched

<!-- story, ui, data, stats, share, i18n, docs, ci -->

## Screenshots or recording

<!-- Required for visual changes (slides, landing, share card), mobile and desktop. Delete otherwise. -->

## Definition of Done

- [ ] PR title and commits follow Conventional Commits: `type(scope): subject`
- [ ] `pnpm lint`, `pnpm typecheck` and `pnpm test` green, `pnpm build` if config or routes change
- [ ] Verified on the preview deployment, not only locally
- [ ] The server token never reaches the client, a log or a cache key
- [ ] Tests for new logic in `src/lib/stats` or persona rules
- [ ] Bug fix: root cause described above, regression test added when practical
- [ ] Strings in every locale, keyboard and screen reader support, `prefers-reduced-motion` respected (UI)
- [ ] New env var added to `.env.example`
- [ ] Docs updated if behavior or a decision changes

## Not verified

<!-- What you could not test (no GitHub token, no preview...). Write "nothing" if everything is verified. -->
