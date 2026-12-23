# ADR-0016: 3D scenes in three.js, loaded without delay

- Status: Accepted
- Date: 2026-12-20 (recorded on 2026-12-23)
- Discussion: #78, #103, #116, #118

## Context

The redesign of #78 made glossy 3D solids the art of every slide, the landing hero, the persona and the recap ([design §5](../design.md#5-sky-3d-solids-and-grain)). three.js is by far the heaviest script of the app, and it blocks the main thread when it starts.

Waiting for the page to settle before loading it fixed the numbers: on the landing, total blocking time went from 1060 ms to 30 to 40 ms (Lighthouse, local production build, #106). But the solids then appeared seconds after the text, which looked wrong (#116).

## Decision

- The solids are drawn in the browser with three.js and React Three Fiber (`src/components/three/`). Compositions are data (`scenes.ts`).
- three.js stays in its own chunk, loaded only in the browser.
- **The look comes before the blocking time:** the story loads the solids right away, and the landing only waits for an idle browser (`defer` on `Universe3D`). The longer delay of #106, #107 and #115 is undone (#118).
- Without WebGL, the CSS solids or the SVG shapes stand in.

## Consequences

- Total blocking time is expected to go up again. It was not measured after #118, nor on a real phone.
- Do not add the delay back to improve a Lighthouse score without a new decision.
- `next/og` cannot draw 3D: the share card uses pictures of the persona scenes, to render again when a scene changes.

## Alternatives considered

- **Load once the page has settled** (2.5 to 3.5 s after `load`): the best blocking time, but the solids arrive visibly late.
- **A shorter delay of 1.5 s:** 190 to 210 ms of blocking time on 3 runs out of 4 (#115), and still a wait.
