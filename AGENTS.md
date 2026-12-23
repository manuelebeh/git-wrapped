# Git Wrapped

## Commands

- One file: `pnpm exec vitest run src/lib/persona.test.ts`; one test: add `-t "night"`.
- Fast tests (3 s): `pnpm exec vitest run --exclude '**/card.test.tsx'`. That file draws real PNGs and takes 20 s: run it when you touch `src/components/card`, `src/messages` or the personas.
- Format, lint, types and all tests, silent when they pass: `./test.sh`.
- Everything CI runs, with the build: `pnpm check`.
- Tests and build need no `GITHUB_TOKEN`. Without it, `"error":"unauthorized"` in the build log and 503 from `/api/account` and `/api/og` are expected.
- `pnpm dev` reads the token from `.env.local`. Do not open that file: if real GitHub data is missing, ask the user.

## Traps

- The look of a share card changed: raise `CARD_VERSION` or `VS_CARD_VERSION` (`src/components/card/card-version.ts`), or browsers and the CDN keep the old image. `card-look.test.tsx` fails until you do.
- A persona scene changed in `src/components/three/scenes.ts`: the card shows a picture drawn ahead of time (`src/components/card/persona/*.png`), which must be rendered again.
- New config file or source folder at the root: add it to `.dockerignore`, an allowlist. The local build and CI pass without it; the production image does not.
- Inside `"use cache"`, return expected failures as values. A thrown error loses its class in production.
- Keep failures cached for seconds or minutes, never for hours (`cacheLife`).
- `StoryPreview.tsx`, `preview-slides.ts` and `sample-stats.ts` in `src/components/landing` are used by nothing. Do not copy or maintain them.
- Animate with Motion. `gsap` is only there for `UniverseField.tsx`.
- ADR-0002 to 0004 (sign-in, session) are superseded: the app has no authentication.

## Decisions

- Design (colours, shapes, layout, motion) belongs to @jeanphilz. Use the existing tokens, and list what needs a design decision in the pull request.
- Commit scopes are a closed list in `commitlint.config.mjs`; no scope is fine too.
- No mention of an AI tool in commits or pull requests, including `Co-Authored-By`.
- A change to a stat or a persona rule updates `docs/stats.md` in the same pull request.

For a feature, a fix or a refactor, follow the `make-change` skill (`.agents/skills/make-change/SKILL.md`).

## Done means

- `./test.sh` exits 0, and so does `pnpm build` if a route, config or dependency changed. Show the commands and their exit codes.
- A visual change was looked at in the running site, on mobile and desktop widths, before you report it.
- What you could not verify is listed under "Not verified" in the pull request.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
