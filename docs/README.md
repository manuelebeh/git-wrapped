# Documentation

| Document                           | What it covers                                                                          | Read it when                     |
| ---------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------- |
| [product.md](product.md)           | Goals, scope, the two modes, user stories and acceptance criteria, quality requirements | Planning or accepting a feature  |
| [stats.md](stats.md)               | Exact definition of every stat and persona rule, GitHub sources, edge cases             | Working on data, stats or slides |
| [architecture.md](architecture.md) | Routes, modules, data flow, cache and privacy boundary, sign-in flow                    | Writing code                     |
| [adr/](adr/README.md)              | Architecture decision records                                                           | Making or questioning a decision |

## Conventions

- Docs are in English. Sections are numbered so they can be cited: `stats §4.2`, `product §3`.
- Stable IDs, never reused: user stories `US-xx`, quality requirements `NFR-xx`, stats `S-xx`, persona rules `P-xx`, open questions `OQ-xx`, decisions `ADR-xxxx`.
- When the code and a doc disagree, open an issue: either the code has a bug or the doc is outdated. Fix one or the other in the same PR as the change.
- A change of scope, of a stat definition or of a decision goes through a pull request reviewed like code.
- Open questions are tracked as GitHub issues (Spike or Decision forms) and linked from the doc.
