# Steering journal

Corrections made to a coding agent, so that the same one is not needed twice. The maintainers write here; agents read it before a change.

- **First time:** add a line.
- **Second time:** turn it into the strongest guard that fits, and note which one. A test or a hook if a machine can check it, else a line in `AGENTS.md`.
- A line that has not been useful for three months goes away, here and in `AGENTS.md`.

| Date       | What the agent did                                                     | Expected instead                       | Times | Guard                                        |
| ---------- | ---------------------------------------------------------------------- | -------------------------------------- | ----- | -------------------------------------------- |
| 2026-12-06 | Picked colours and shapes for the persona slide (#41)                  | Leave design to @jeanphilz             | 1     | `AGENTS.md`                                  |
| 2026-12-07 | Reported a visual effect as done when it could not be seen             | Look at the running site first         | 1     | `AGENTS.md`                                  |
| 2026-12-19 | Mentioned an AI tool in pull requests (#106 to #109), after being told | No mention in commits or pull requests | 2     | `AGENTS.md`; a commitlint rule if it returns |
