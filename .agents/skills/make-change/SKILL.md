---
name: make-change
description: The working loop for a code change in this repository - explore, plan, implement, verify, review. Use for a feature, a bug fix or a refactor that touches src/. Not for questions, docs-only edits or dependency bumps.
---

# Make a change

## 1. Explore

- `git status --short` first. If files you did not change are modified, ask before touching them.
- Read the code involved and the section of `docs/` that defines it (`docs/README.md` says which).
- Read `docs/journal-steering.md`: do not repeat a correction the user already made.

## 2. Plan

Write in a few lines: the behaviour that changes, the files, how you will prove it, and what you leave out. Wait for the user's agreement when the change:

- adds a dependency, a route or an environment variable;
- touches `src/lib/github`, the security headers, `infra/` or `.github/`;
- needs a design decision (it belongs to @jeanphilz);
- cannot be undone with `git revert`.

Otherwise state the plan and go on.

## 3. Implement

- One small change at a time. An unrelated problem you notice goes in your report, not in the diff.
- For a bug or for logic, write the test first and see it fail for the right reason.
- If the same attempt fails twice, stop and say what you know. Do not weaken a test or a check.

## 4. Verify

- `./test.sh`, and `pnpm build` if a route, the config or a dependency changed.
- Something visible: look at it in the running site, on mobile and desktop widths.

## 5. Review

Have the diff read by someone who did not write it, then fix what is confirmed:

- Claude Code: `git diff main > "$TMPDIR/review.diff"` (new files need `git add -N` first), then the `reviewer` agent with the goal of the change and that path. It has no shell, so it cannot change anything.
- Codex: `codex review --base main`.

## 6. Report

What changed, the commands you ran with their exit codes, what you did not verify, and the problems you noticed and left alone. Commit, push or open a pull request only when the user asks.
