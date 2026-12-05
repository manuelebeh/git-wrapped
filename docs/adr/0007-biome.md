# ADR-0007: Biome instead of ESLint and Prettier

- Status: Accepted
- Date: 2026-12-05

## Context

Next.js 16 removed `next lint` and offers ESLint or Biome when creating a project. We want one fast tool for linting and formatting.

## Decision

Biome, configured from the `create-next-app --biome` template: recommended rules, `next` and `react` domains (hooks rules, `<img>` and `<head>` rules, `next/script` rules), Tailwind directives in CSS, import sorting, single quotes in YAML.

## Consequences

- One tool for TypeScript, JSON, CSS, YAML and Markdown; it runs in milliseconds in hooks and CI.
- A few niche `eslint-config-next` rules have no Biome equivalent (e.g. internal links with `<a>`, font loading checks); reviewers keep an eye on them.
- Contributors install the Biome editor extension instead of ESLint.

## Alternatives considered

- **ESLint + Prettier**: more rules, two tools, slower.
