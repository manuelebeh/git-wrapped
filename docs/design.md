# Design

The look and motion of the story and the share cards. Values here are the source of the design tokens (`src/app/globals.css`); change them here first.

The art direction follows GitHub's own visual language: the 3D poster solids of GitHub Universe, the night-blue Copilot sky, and Copilot-style bento cards for the recap. The shapes, palettes and compositions are our own, drawn in code; no artwork, logo or mascot is taken from GitHub's material.

## 1. Five rules

1. **One dark ground.** Every slide sits on `ground`. Text is never set on anything lighter.
2. **One key colour per chapter.** Headlines, numbers, body and charts of a slide take the chapter's `key`. A chapter keeps its key until it ends (§2).
3. **White is for the frame.** White is for controls, the progress bar and hints, never for a headline.
4. **Colour lives in the solids, at the edges.** The 3D solids stay in the top band, the bottom band or the corners. The middle third is ground, and text goes there (§5).
5. **Things arrive, then hold still.** Text fades and rises once, with no bounce, then does not move. Only the art and the grain keep moving (§6). The logo's opening settles with a give that is barely seen (§12).

## 2. Colour

A "syntax highlighting" palette on a night-blue ground, under a Copilot-blue sky. Every key passes WCAG AAA (7:1) on `ground`.

| Token    | Value     | Contrast on ground | Chapter                                    |
| -------- | --------- | ------------------ | ------------------------------------------ |
| `ground` | `#0A0B1E` |                    | Every slide                                |
| `white`  | `#FFFFFF` | 18.4:1             | Controls, progress bar, hints              |
| `green`  | `#6CF0A0` | 13.2:1             | Activity: intro, total, breakdown, heatmap |
| `cyan`   | `#78C8FF` | 10.9:1             | Rhythm: streak, rhythm                     |
| `amber`  | `#FFB36B` | 12.0:1             | Code: languages, repositories              |
| `pink`   | `#FF92C9` | 8.5:1              | You: persona, summary                      |
| `lilac`  | `#B5A3FF` | 8.7:1              | Persona only (US-12)                       |
| `coral`  | `#FF9C7D` | 9.1:1              | Persona only (US-12)                       |

- **Text is white.** Words that carry the data are full white; the rest of a sentence is translucent white (about 50%), like GitHub's Copilot pages. Keys and hues never colour text: they live in the solids, the skies, the inline assets, bars, glows and rings.
- Green is kept to a minimum: the Activity chapter glows lilac-blue, not green.
- Text on a `key` fill (a pill, a bar) is `ground`.
- The sky has four tokens, `sky-1` to `sky-4` (indigo, violet-blue, Copilot blue, aurora green). Each key also has a `ramp` of 6 colours, used only by art (the opening sequence). A ramp never runs through its key's hue only: a green chapter glows with blue and gold at its cores, so slides do not look monochrome.
- The persona slide takes the persona's own key (US-12; the share cards take the colour the user picks, §13): one of the four chapter keys, or `lilac` or `coral`, which are never a chapter's key. It is set with `data-key` and listed in `src/components/persona/personas.ts`. It is the only slide whose colour depends on the data.
- Two keys never share a slide. Data charts (heatmap, hours, languages) use shades of the slide's key, from 20% to 100%.

## 3. Type

| Role          | Family                                     | Settings                        | Used for                                        |
| ------------- | ------------------------------------------ | ------------------------------- | ----------------------------------------------- |
| Display       | Mona Sans (variable), Archivo still loaded | width 125%, weight 800          | Headlines, numbers, list rows                   |
| Display light | Mona Sans, Archivo as fallback             | width 125%, weight 420          | The non-data words of a stat headline, eyebrows |
| Hero numeral  | Mona Sans, Archivo as fallback             | width 110%, weight 800, tabular | The giant count of a slide                      |
| Text          | Mona Sans, Geist still loaded              | weight 450, 700 for data        | Body, hints, captions                           |

Mona Sans is the primary face. Archivo and Geist stay on the page as fallbacks and remain registered for the share card.

- Sizes scale with the frame width (§4): hero numeral about 50% of the width, headline about 6%, body 4%.
- In a sentence headline, the data is weight 900 and the rest is display light: same colour, same size.
- Bold in body text marks data only: a number, a name, a date.
- Sentence case everywhere. Centred on slides; left-aligned only in ranked lists and cards.

## 4. Layout

- The story fills the screen of a phone in portrait. Elsewhere it is a 9:16 frame, centred, at most 430 px wide and never taller than the screen, with the ground around it. Content is laid out in the frame and scales with its width (`cqw`); it never reflows into columns. Heights are fractions of the frame, so a taller phone gets more ground, not a different layout.
- **Desktop** (at least 900 px wide, landscape): the frame is larger (at most 560 px wide, the screen height minus 4 rem), with square corners (4 px) and a thin ring. The ground around it carries ambient light: the chapter's own ripples blown up to the whole screen, a halo in its key behind the frame, and grain; it cross-fades when the chapter changes and leans a few percent away from the pointer. Round, high-contrast arrow buttons (64 px, white 2 px border) sit right beside the frame, and the keys (← → space) are drawn underneath in white. The frame itself does not change: same layout, same cqw sizes. A phone sees none of this. Provisional look, for JP to review.
- Safe areas are respected (`env(safe-area-inset-*)`).
- **Top:** the progress bar, one segment per slide (US-03), then a row with the avatar and login on the left, sound, pause and close on the right (§8).
- **Middle third:** the text block, centred.
- **Bottom:** the share pill on the summary slide only, and hints.
- Tap zones: the left half goes back, the right half goes forward (US-03). A press longer than 250 ms is a hold: it pauses while held and does not move. The tab being hidden also pauses.
- ← and → move, Space pauses. Previous and next are also real buttons, visible on keyboard focus, for screen readers. The current slide is announced ("Slide 2 of 10" and one sentence about it).

## 5. Sky, 3D solids and grain

**The Copilot sky** (`src/components/backdrop/CopilotSky.tsx`, CSS only) is behind every screen, in five variants after GitHub's own pages: `aurora` (lines of light curving along the horizon, the Copilot hero), `arcs` (concentric purple arcs falling from the top), `planet` (a glowing planet horizon, the dashboard), `nebula` (soft colour clouds drifting) and `spotlight` (a glow from the top only). Each takes a `hue` (violet, blue, magenta, teal, ember). Star dust, grain and a vignette sit on all of them.

- Each slide has its own look (`story-scenes.ts`: sky, hue, composition), and consecutive slides never share one, so the story moves through several colours.
- In the story the `planet` sky starts its horizon lower (`STORY_HORIZON`, 72 % of the frame instead of 60 %): the bright line would otherwise cross the last line of text and read as a strikethrough.
- On desktop the ground around the frame is the same sky, blurred and dimmed, so the frame reads as a window onto it. The keys (← → space) sit in a glass pill under the frame.
- The recap's cards each get a small sky of their own, in turn, while awake, or all of them on a phone (§10).

**Inline assets** (`src/components/story/InlineAsset.tsx`): small lacquered pills and orbs carrying a GitHub Octicon (or a glowing `{ }`), the height of a capital, set inside a sentence like Universe's titles. Messages place them with empty tags (`<code></code>`, `<repo></repo>`…), so each language puts them where its sentence wants them. They also mark the rows of lists and the labels of the recap's cards. Decorative: hidden from screen readers.

**Universe solids** (`src/components/three/`, three.js with React Three Fiber) are the art of each slide, in the poster language of GitHub Universe: stacked extrusions, half-pipes, arches, quarter discs, petals, orbs, four-point stars, rounded and glass cubes, rings and capsules, painted with vertical gradients (`PALETTES` in `scenes.ts`) under a glossy clear coat, with fine white wires and nodes.

- Each slide picks a composition in `src/components/three/story-scenes.ts`. Compositions are data (`scenes.ts`), in canvas coordinates, so the same scene fits the story frame and the landing hero.
- Solids sit in the top and bottom bands and run off the frame like the posters. The band `|y| < 0.3` stays clear for text.
- One entrance (rise, scale, a quarter turn), then a slow float and spin, and a slight lean toward the pointer.
- Pausing the story stops their clock. With `prefers-reduced-motion` they are drawn once in their final pose. Off screen or in a hidden tab the canvas stops.
- Lighting comes from light panels built in the scene: no HDR file, as the CSP allows no outside fetch.
- Without WebGL, the CSS solids (`UniverseField.tsx`) stand in on the slides, and the SVG shapes on the persona.
- Slides that fill the frame (lists, bars) take a `corners` composition, whose solids keep to the corners only: none on the edge, level with the rows, where it would touch an icon or a number.
- The opening title card rings the user's name with solids that burst out of the centre and settle.
- The landing has a hero composition around the story preview; the persona slide has one composition per persona; the recap's key cards carry one solid each. A recap card is a dark glass at rest and wakes when hovered or tapped (below).
- **Grain:** fine monochrome noise over the sky, re-rolled about 12 times a second, overlay blend, low strength. Never over the avatar.
- The share card (next/og) cannot draw 3D: it shows the persona's 3D composition as a picture drawn ahead of time (`src/components/card/persona/*.png`, from `scenes.ts`; re-render them when a persona scene changes; the SVG shapes stand in if a file is missing), over a sky seen through the edge lens (§13). Its text follows §2: white, with the light words at 55%.

## 6. Motion

Motion uses the `motion` package. Every slide plays in the same order:

1. **Slide change** (0 ms): a short vertical push, 380 ms, fast start and long settle. The top bar does not move.
2. **Hero enters:** fade and rise 40 px, 650 ms, ease-out without overshoot.
3. **Siblings follow** 100 ms apart, in reading order.
4. **Body fades in** 800 ms after the hero, opacity only, 750 ms.
5. **The progress segment fills** linearly for the slide's reading time, ending on its last beat.

| Token          | Value                              | Use              |
| -------------- | ---------------------------------- | ---------------- |
| `ease-out`     | `cubic-bezier(0.25, 0.9, 0.35, 1)` | Every entrance   |
| `ease-push`    | `cubic-bezier(0.2, 0.6, 0.35, 1)`  | Slide change     |
| `ease-count`   | `cubic-bezier(0.45, 0, 0.4, 1)`    | Number count     |
| `dur-enter`    | 650 ms                             | Fade and rise    |
| `dur-push`     | 380 ms                             | Slide change     |
| `dur-count`    | 1,900 ms                           | Count from 0     |
| `stagger`      | 100 ms                             | Between siblings |
| `stagger-body` | 800 ms                             | Hero to body     |

- **Counts:** a hero number counts from 0 on `ease-count`, whole numbers only, tabular figures so it does not jitter. The body fades in at about 75% of the count.
- **Reading time:** 3 to 7 s per slide, set per slide; a slide with a count lasts at least the count plus 2 s. Pausing stops the segment and the counts.
- No bounce, no spring wobble, no overshoot. The only exception is the logo's opening, whose give stays under 2% (§12).
- **`prefers-reduced-motion`:** no auto-advance (NFR-05), no push, no rise, no count: content appears at once, with at most a 150 ms opacity fade.

## 7. Slides

| #   | Slide        | Story | Chapter  | Template                                                                       |
| --- | ------------ | ----- | -------- | ------------------------------------------------------------------------------ |
| 1   | Intro        | US-04 | Activity | Teaser: avatar, name, year                                                     |
| 2   | Total        | US-05 | Activity | Hero count, then the change vs last year                                       |
| 3   | Breakdown    | US-06 | Activity | Divided list with bars: commits, pull requests, issues, reviews, public pushes |
| 4   | Heatmap      | US-07 | Activity | Chart: the contribution grid, busiest month                                    |
| 5   | Rhythm       | US-09 | Rhythm   | Weekday bars, weekend share, peak hour                                         |
| 6   | Time         | US-08 | Rhythm   | Hero count (hours), then streak and days off in a divided list                 |
| 7   | Languages    | US-10 | Code     | Ranked list of 5 with shares                                                   |
| 8   | Repositories | US-11 | Code     | Ranked list, repositories created, stars                                       |
| 9   | Obsession    | —     | Code     | Reveal: the repository with the most commits, one line with its share (S-21)   |
| 10  | Kinds        | —     | Code     | Ranked list of up to 4 project kinds, then the uncommon projects (S-22, S-23)  |
| 11  | Origin       | —     | You      | Reveal: the first public repository and its date (S-26)                        |
| 12  | Trophies     | —     | You      | Two-column grid of up to 6 GitHub achievements (S-25)                          |
| 13  | Persona      | US-12 | You      | Reveal: name, pop shapes, one line                                             |
| 14  | Summary      | US-13 | You      | The share cards, swiped from left to right, and the share buttons              |

A slide with nothing to show is left out.

The empty year (US-14) is intro, a "quiet year" slide and the summary, in the Activity chapter.

## 8. Voice and sound

- Second person, short: one headline of 5 to 8 words and one line that gives the number its meaning. French uses "tu", German "du", Spanish "tú", Italian "tu", Brazilian Portuguese "você".
- Fun and kind; never mock a small number (US-12).
- No exclamation mark in headlines: the humour comes from the wording.
- **Sound** (`src/lib/sound/`): a generated score and a few cues, all synthesised with Web Audio: no file to license, nothing fetched from outside (CSP). Provisional sounds, for JP to review. Nothing in the story depends on audio.
- **Few cues, each on a moment:** the intro's build and jump (§9), a new chapter, a count ticking up the scale and landing on a chord, the persona's snare roll and reveal in its own chord, each trophy, and a copied or shared link. No sound on a plain slide change, a tap or a pause.
- **The score** is in D major, so nothing clashes. Each chapter has its own four-chord progression and the slide sets how full the band is (pad, then arpeggio and bass, then hats, then kick): calm at the intro, fuller in Code. It drops to the pad before the persona, and the whole band comes in on the reveal. The summary resolves on the home chord. Paused or held, the music goes under water (low-pass) instead of stopping; a hidden tab stops the audio clock.
- **On by default, never before a gesture.** Browsers start audio only after a gesture: the landing's submit, or the first tap on a shared link. The sound button sits left of pause (M toggles it); the choice is remembered.
- **Packs** (`src/lib/sound/packs.ts`): the same cues and score on other instruments: `nebula` (default, glassy bells and soft synths), `arcade` (chiptune), `minimal` (cues only). `?sound=arcade` tries one and keeps it. A pack can name recordings in `public/sounds/` to replace any cue, or a loop to replace the score.

## 9. Opening sequence

Between the landing form and the story, a short full-screen sequence (`src/components/intro/`). Provisional look and timing, for JP to review.

1. **Cruise to jump (0 to 1.6 s):** a starfield on `ground` accelerates on a cubic curve; the stars are `white`, the key and the top of the ramp, drawn as streaks. The login is a quiet, wide-spaced label that the stars overtake.
2. **Jump (1.6 s):** a flash in the key, five ribbons of the ramp sweeping across, and the stars stop.
3. **Title card (1.7 s):** a soft shape of light in the ramp, blurred, and the login large in the key with "Wrapped" and the year, sharpening from a blur.
4. **Lift (at least 3.4 s):** the sequence stays until the story is ready (the route has changed and the loading screen is gone), at most 12 s, then fades and zooms away over 800 ms as the first slide enters. The GitHub data loads while it plays, so it hides the wait instead of adding to it.

- Two frames look like glitches and are intended: just before the jump the streaks stretch into long horizontal lines that cross the login label (the stars "overtake" it), and just after, the login is still blurred while it sharpens (step 3).
- A click or Escape skips the minimum time; the sequence still waits for the page.
- With `prefers-reduced-motion` there is no sequence: the story opens directly.
- The loading screen keeps the starfield at its slow cruise, so a slow request looks like a continuation.
- Sound (§8): a rising whoosh with the stars, then an impact and a shimmer on the flash.

## 10. Recap cards

The recap after the story, and the profile details of the head to head (§11), use the same bento (`RecapBento`, `BentoRecapCard`).

- **At rest:** the card is plain `ground`. Only its rim shines (a still highlight, never animated) and the decorations inside it, the label pill, the inner frame and the divider above the detail, draw a hairline border. No sky, no solid.
- **Awake** (pointer on it, a tap): the mini sky fades in over 500 ms, a 3D solid rises in the card's corner (the card's own composition, or a random one), the rim lights up in the chapter key and the hairlines melt away. One card is awake at a time. The sky mounts the first time a card wakes and the solid only while it is awake, so a page holds at most one WebGL context for its cards. Waking is decoration: a card is not a tab stop, its text is read in order.
- `prefers-reduced-motion`: nothing fades; the solid is drawn once in its final pose.
- **On a phone** (the recap only, under 640 px): two rows of square tiles swiped from left to right, the contributions tile spanning both, contents centred. There is no pointer to wake a card with, so every card on screen shows its moving sky at once, over a darker middle; its halo is left out (the scroller would cut it), and a tap still raises a solid. A tile's value shrinks so that its longest word fits, and its detail stops at 4 lines; with a mouse (a narrow window) the scroll bar shows. A touch screen wider than that keeps the bento, with every card lit. Provisional look, for JP to review.

## 11. Head to head

`/vs/{left}/{right}`, the current year of two people (the year that just ended, during January). The page keeps the dark ground and the `you` chapter key; the key fills marks (badges, bars, the score pill), text on it is `ground`, and no text takes a hue.

1. **Duel:** two profile panels (round avatar, login) face to face with the score between them in large figures, the winner's in white and the other's dimmed to 45% (4.5:1) ("0 – 4, over four rounds"). The winner's panel takes a key border and a _Winner_ badge. One headline under it says who won ("@x wins", or "All square").
2. **Rounds:** four recap cards (§10), one per counted metric: commits, longest streak, active days, stars (all-time, over the user's most starred public repositories). Each shows both values face to face with the logins under them; the loser's value is at 50% (5.3:1 on `ground`, readable at any size), the winner's has a key pill with the gap it won by ("+3,247"), and a thin line splits at `left / (left + right)` with the winner's side in the key (a tie: both at 25% and a "Level" pill). Hovered, a card wakes with its own sky like the recap cards. Two quiet cards below, busiest month and top language, never count. A line above says which rounds count.
3. **Profiles:** a tile per person. Opening one shows that person's recap cards (§10) under the tiles, with a link to their story; one is open at a time.
4. **Share panel:** five sky colours, three sizes (Story 1080×1920, Square 1080×1080, Wide 1440×1080), download, send to an app (`navigator.share`), copy link and six networks (X, Facebook, LinkedIn, WhatsApp, Reddit, Threads) as links that open in a new tab.
5. **The card** (`/api/og/{locale}/vs/{left}/{right}/{format}?hue=`) is drawn like the share card (next/og, same fonts) with the avatars, the same rows and bars, and the colour as ink and glow. The wide format stands the card, narrower, on the ground over the year in the ink at 13%. The link preview (`og:image`) has its own 1200×630 format, the 1.91:1 that X, LinkedIn and Facebook show uncropped: the duel, headline and score on the left, the four rounds on the right, no informative rows.
6. **Edge lens:** the preview of the card in the share panel goes through the same lens as the opening sequence (§9): the rim stretches with a chromatic fringe, the centre stays sharp. It is strongest as the image arrives and while the pointer is on it, then rests at about half. The card lens is gentler than the opening's (wide safe zone, light stretch), because the card has text up to its edges. The downloaded image is never distorted. Without WebGL, or before the image has loaded, the plain image shows.
7. **Landing:** a strip between the hero and the footer, with a line of copy on the left and, on the right, two login pills around "vs" and a _Compare_ button. Each pill starts with a short visible label (_You_, _Friend_) before the "@"; the placeholders are example logins.

## 12. Logo

A disc notched by a tilted bookmark. The shape is the designer's and is used as drawn (`src/components/brand/logo-paths.ts`): never redrawn, rounded or re-proportioned.

| Version     | Disc      | Bookmark  | For                            |
| ----------- | --------- | --------- | ------------------------------ |
| Original    | `#CCCCCC` | `#000000` | Light backgrounds, print       |
| White       | `#666666` | `#FFFFFF` | One-colour use on dark         |
| Brand       | `sky-4`   | `sky-3`   | The 3D opening, the icons      |
| On blue     | `sky-1`   | `sky-4`   | On a `sky-3` ground            |
| Translucent | white 40% | white 95% | The app's header, over the sky |

- Files (SVG and 1024 px PNG): `docs/assets/logo/`.
- Favicon and home-screen icon: the brand version on a `sky-1` square (`src/app/icon.svg`, `favicon.ico`, `apple-icon.png`).
- Link preview of the landing (`src/components/landing/link-preview.png`, 1200 × 630): the translucent version over the name in Mona Sans 900, on `ground` with a `sky-2` glow from the top and a `sky-3` glow from the bottom. No other text, so one picture serves every locale. Provisional look for JP.

**Opening** (landing only, once per visit, `LogoSplash.tsx`). Only the sky is on screen with it:

1. **Appearance (0 to 1 s):** the logo comes up softly in 3D, a short way behind, blurred, in its colours (green disc, blue bookmark). It glides into place and clears.
2. **Settle (0.75 to 1.35 s):** no bounce. A give of at most 2%, barely seen, like a system animation on an Apple device (`logo-motion.ts`).
3. **To white (1.3 to 1.9 s):** white bookmark on a see-through disc, turned so its depth shows. It holds, then turns to face front (2.3 s).
4. **Flight (800 ms):** it becomes the flat white mark, which flies to the header.
5. **Then the page:** the title, the form, the header, the 3D solids and the rest come in (§6).

"Once per visit" is a flag in the tab's `sessionStorage`, read before the first paint; it holds no data about the visitor.

The 3D shapes are extruded from the flat paths, with no bevel, so the outline is the designer's. A click or a key ends the opening at once. With `prefers-reduced-motion`, without scripts or without WebGL, there is none. **Trade-off:** the title is painted about 3 s after the page, which raises the landing's LCP.

## 13. Share cards

Up to three cards per Wrapped (US-13, US-14) in the story format, and one picture for link previews, drawn by next/og (`src/components/card/ShareCard.tsx`, content in `card-content.ts`). Provisional look, for JP to review.

**The three cards**, swiped from left to right under the card's title (`CardCarousel`): one in the middle, the edges of its neighbours dimmed beside it, a dot each. The page after the story shows them side by side on a wide screen. Share, download and the colour apply to the card in the middle.

| Card (`?card=`) | Title               | Picture                                 | Below it                                                                                                                                                  |
| --------------- | ------------------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `year`          | Your year in code   | The avatar, or the persona's 3D picture | Top 5 languages and top 5 repositories, ranked; contributions, commits                                                                                    |
| `highlights`    | Your highlights     | The year by month, four across          | Favourite repository across both columns (its commits), longest streak (its dates), busiest month (its contributions), favourite weekday, active days     |
| `persona`       | You, as a developer | The persona's 3D picture, in a disc     | The persona's name across both columns; up to 2 of pull requests, reviews, stars on the top repositories (all-time, S-27), issues; the persona's sentence |

A value with nothing behind it is left out. The highlights card needs two of its first four facts. Repositories are named without their owner, unless two of them share a name.

**One layout** (1080 × 1920): the picture (820 high) on the background; below, on the plain ground, the login and the year ("2025 in code", "… so far" for the current year), then the information in two columns (a small label at 55% over a large white value, and a note; a single long name shrinks to 48, then is cut with "…"); at the foot, the logo and the site's host. Margins 80.

**Background** (`card-background.ts`): one of the five sky hues (§5), with arcs falling from the top and rising from the bottom, seen through the strong edge lens of the opening sequence (§9, `LENS_STRONG`). next/og runs no shader, so the picture is computed pixel by pixel at half size and stretched. **Only the background is distorted:** every word, number and chart is drawn on top of it, or below it. On the story cards it covers the top 980 px, brighter and with no calm middle, and fades into the ground before the text. On the link preview it covers the whole picture and its middle stays dark, so that white text keeps 7:1 (`card-background.test.ts`).

**Colour choice:** `violet`, `blue`, `magenta`, `teal` or `ember`, picked for each card (`HuePicker`, the dots of §11). The cards start in `violet` (pink into blue), `ember` and `teal`. The choice is kept from the story to the page after it, and touching the cards or the dots pauses the story. The URLs are `…/story?card=…&hue=…&v=…` and `…/link?hue=…&v=…`; any other query string is redirected to the canonical one. A shared link's preview is in `violet`.

**Two assets** at most on a card: its picture (or the chart) and the logo (§12).

**Link preview** (`og:image`, 1200 × 630): the persona on the left (picture 300, name up to 72) on dark glass, and a column of 736 on the right: a header (avatar, login, year, logo), the contributions up to 112, up to 6 tiles in 3 columns (the first that are not zero of commits, pull requests, longest streak, busiest month, stars, reviews, active days, busiest weekday, issues) and the year's grid (cells 10, gap 3). Margin 40.

- **Type:** Mona Sans, from static files: 900 for the numbers, the persona name, the headline and "Git Wrapped", 700 for the login, the ranked names and the persona's sentence, 400 for the rest. Names and numbers shrink until their longest word fits; a ranked name too long for its column is cut with "…".
- **Colour:** text is white, labels and notes at 55%. The hue's ink colours only the year's grid.
- **Empty year** (US-14): a single card, with no picture or numbers. The headline of the "quiet year" slide sits under the background (88).
- **No Wrapped to show** (unknown user, error, rate limit): "Git Wrapped" at 120 over the landing's title at 48, centred, on `ground` under a blue and a `pink` glow.
