# Chess story mobile scroll assessment — 29 November 2026

**Follow-up: the first-pass phone-fix conclusion was not supported.** The owner reported continued lag and supplied a screenshot showing the thread statistics and club narration together. The profiling below describes commit `f324265`; it missed a browser-height mismatch and does not establish that the owner’s phone was fixed.

## Initial rendering pass (`f324265`)

The story remains one native page scroll. No Next/Continue buttons are required. On compact screens, dense data charts advance at narration beats; the thread field fades and folds as one prepared image. Existing guesses, chart switches, username entry and recognition-card taps remain interactive.

| Before | After | Why |
| --- | --- | --- |
| About 2,000 canvas curves constructed, painted and uploaded during the thread weave | A prepared transparent field image, with live foreground strands; scroll changes transform and opacity (`thread-bridge.js`, `thread-field.js`) | Removes the rendering spike at the point reported by the owner; the field still represents 2,017 people |
| Every layout change sampled whole page-length SVG curves using repeated native `getPointAtLength` calls | Linear sampling of the existing cubic controls; cached source crossings (`thread.js:118`, `wooden.js`) | A later card/layout change could cause a roughly 1.5-second stall unrelated to the active chart |
| Independent scroll callbacks interleaved geometry reads with style writes across mounted scenes | Shared read/write phases and inactive-scene guards (`scroll-frame.js`, `parts.js`, `follow.js`, `hub.js`) | Reduces repeated synchronous style/layout work and background activity |
| First-question charts reconciled thousands of separately styled marks during scrolling | Compact charts use narration beats and grouped SVG paths (`ratings.js:75`) | All 1,388 scatter points and 1,252 pace points remain; the optional reader cohort is retained too |
| Hundreds of SVG transforms, opacity changes and staggered transitions competed with touch scrolling | Dense touch-chart transitions settle immediately; wide-screen transitions remain (`chess.module.css`) | A flick cannot leave a queue of old chart animations catching up |
| Each current card resized its chart; long cards could reduce a board to a thumbnail | Stable per-question chart room and a lower reading band, capped at 32svh (`parts.js`, `chess.module.css`) | Long text passes behind the chart as its remaining lines enter the band; there is no nested scroll area |
| A hundred separate SVG miniature images decoded as the queen-loss grid appeared | One 696-position WebP image sheet, with an SVG fallback for uncatalogued positions (`wrong-stage.js`, `mini-boards.json`) | Avoids repeated image-document decoding while preserving positions and board orientation |
| Long board captions extended beyond a small screen | Wrapping HTML captions and reserved caption space on compact layouts (`wrong-stage.js`) | Captions remain readable at 320px |

## Measured behavior

The baseline is commit `00a1c2b`. Both runs used a production build, Chromium at 390×844, touch/coarse-pointer emulation, device scale factor 2, 4× CPU throttling, and time-based native `scrollTo` updates across the complete 76,782px story. Each measured chunk moves 1,800px over 900ms. Instrumentation also records callback costs, so these numbers are comparative diagnostics, not a hardware FPS guarantee.

The table reports the **worst chunk's 95th-percentile frame interval** in each region, rather than an average that could hide a freeze.

| Region | Baseline | Fixed |
| --- | ---: | ---: |
| Opening, board and phone | 67ms | 33ms |
| Thread field and weave | 417ms | 33ms |
| What we say | 600ms | 33ms |
| When things go wrong | 1583ms | 50ms |
| What our choices reveal | 83ms | 33ms |
| Ending and method | 33ms | 17ms |

Frames over 50ms across the complete run fell from 96 to 10. These desktop-emulation results did not cover changing mobile browser chrome and were insufficient to establish resolution on the owner’s phone.

## Validation

- Production build with `SHOW_DRAFTS=1 npm run build`, `npm run typecheck`, and `git diff --check`.
- 320×640, 375×812, 390×844, 768×1024, 1024×768 and 1440×900: 110 forward/reverse step checks per size, stable mobile graphic room, reduced motion, no horizontal page overflow and no page errors.
- Normal pointer clicks, without forced clicks, at 320, 375 and 1440px: chart switches, username prediction, queen decision and recognition selection; mobile chapter jumps in both directions.
- Forward/reverse bitmap-to-board alignment at 320, 375 and 390px: under 1px drift, no premature bitmap display, and no page errors.
- Every text fragment in the longest card of each data question becomes exposed in the lower reading band at 320 and 375px, checked by geometry and hit testing.
- Fixture-backed reader at 375px: rating/pace switches, the reader's pace cohort, preserved data-point counts, no page errors or overflow. No live Chess.com request was needed.
- Cached source crossings checked against the rendered cubic controls at all five required widths (under 0.05px error); the drawn curve itself is unchanged. Native SVG point queries have their own approximation error, up to about 0.3px in these curves.

Reproducible browser checks live in the data-stories repository under `chess-story/checks/scroll-*.cjs`. Evidence is retained under `output/chess-mobile-scroll-2026-11-29/` in that repository.

## Follow-up: browser chrome and full-screen narration flow

The screenshot’s overlap can be reproduced without scrolling. At scrollY 13,185px, increasing JavaScript `innerHeight` from 844px to 944px while the CSS stage stays 844px rewinds the completed weave from 1 to 0 and restores the statistics from opacity 0 to 1. The club card remains in place. Mobile browsers can change their visible viewport as their toolbar opens/closes; the long pinned timeline was dividing CSS `100svh` distances by the changing JavaScript height.

All story progress, reading thresholds, recaps, message transitions and reader hops now use the actual stable CSS stage height through `viewport.js`. Scroll-rest spacers use `svh` too. Visible-viewport culling still uses the real browser viewport. In the reproduced case, changing the browser height no longer rewinds the weave or restores the statistics.

The owner also requested that later narration scroll through the whole screen like earlier boxes. The bottom-sticky cards, measured card-height reservations and clipping band are removed. Each card stays in document flow and passes over the pinned graphic from bottom to top. The graphic does not resize as the card passes. Existing choices and chart controls remain available as their boxes pass.

Current regression checks:

- Simulated toolbar expansion/contraction at 18 story positions, at three phone sizes and DPR 3: 216 height changes, with no scene/step rewinds or page errors.
- 48 narration cards at each of four mobile/tablet sizes: all follow native page scrolling at bottom, middle and top positions, without sticky positioning or clipping.
- The mobile weave and club use the same board framing, with the complete board inside the viewport.
- Scripts are retained in this repository as `scripts/stories/chess/check-mobile-viewport.cjs`, `check-mobile-card-flow.cjs` and `check-mobile-handoff.cjs`; they use Playwright Core supplied through `PLAYWRIGHT_MODULE` and an optional `CHROMIUM_EXECUTABLE`.

These are browser regressions, not physical-device confirmation. The owner’s phone must confirm the new deployment before the original mobile issue can be called resolved. No mandatory Next/Continue interaction has been introduced.

After refreshing the exported games/people, regenerate derived image assets with `node scripts/stories/chess/make-mini-boards.cjs` and `node scripts/stories/chess/make-thread-field.cjs`. The miniature atlas retains a fallback for new reader positions.
