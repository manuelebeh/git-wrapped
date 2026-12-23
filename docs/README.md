# Documentation

| Document                                   | What it covers                                                                   | Read it when                                    |
| ------------------------------------------ | -------------------------------------------------------------------------------- | ----------------------------------------------- |
| [product.md](product.md)                   | Goals, scope, user stories and acceptance criteria, quality requirements         | Planning or accepting a feature                 |
| [stats.md](stats.md)                       | Exact definition of every stat and persona rule, GitHub sources, edge cases      | Working on data, stats or slides                |
| [design.md](design.md)                     | Colours, type, layout, background art, motion, voice of the story and share card | Working on the story, a slide or the share card |
| [architecture.md](architecture.md)         | Routes, modules, data flow, cache and secrets, errors                            | Writing code                                    |
| [adr/](adr/README.md)                      | Architecture decision records                                                    | Making or questioning a decision                |
| [journal-steering.md](journal-steering.md) | Corrections made to coding agents, and the guard each one got                    | Correcting an agent, or before a change by one  |

## Conventions

- Docs are in English. Sections are numbered so they can be cited: `stats §4.2`, `product §3`.
- Stable IDs, never reused: user stories `US-xx`, quality requirements `NFR-xx`, stats `S-xx`, persona rules `P-xx`, open questions `OQ-xx`, decisions `ADR-xxxx`.
- When the code and a doc disagree, open an issue: either the code has a bug or the doc is outdated. Fix one or the other in the same PR as the change.
- A change of scope, of a stat definition or of a decision goes through a pull request reviewed like code.
- Open questions are tracked as GitHub issues (labeled `type:spike` or `type:decision`) and linked from the doc.
