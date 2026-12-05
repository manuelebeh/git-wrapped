# ADR-0010: TypeScript 7

- Status: Accepted
- Date: 2026-12-05

## Context

Dependabot proposed TypeScript 7.0.2 (released July 2026, rewritten in Go, much faster). TypeScript 7 has no JavaScript compiler API yet. Next.js 16.5 supports it: `next build` runs the project's `tsc` command instead of the API by default.

## Decision

Use TypeScript 7.

## Consequences

- Faster type checking locally and in CI.
- Next.js prints raw `tsc` diagnostics during the build (no Next.js-specific error frames).
- The Next.js TypeScript plugin for editors needs the JavaScript API: it does not work with TypeScript 7. Use the "TypeScript (Native Preview)" VS Code extension.
- Tools that need the TypeScript JavaScript API (e.g. typescript-eslint) would need TypeScript 6 side by side; we do not use them.

## Alternatives considered

- **Stay on TypeScript 5**: works everywhere, slower, and falls behind.
