# L-029: result

Status: record.

Built in the main checkout from 7645baa, uncommitted. Width and two of the three faults are built, each with a line that failed first in three engines. Tier and fault 2c are not built; the reasons are below.

## 1. A visitor changes the width (built), and the tier (not built)

**Width.** Settings has a fourth control, `ui-field label="Width"` around `ui-select name="width" data-site="width"`. Its options are Full, 1280px, 768px and 380px. The widths are `WIDTHS` in `site/copy.mjs`, an input with its reason: each is a width the grid walk visits (`GRID_WIDTHS`), and a width is the one length on a page that is not a line in F (D36). `site/index.html` writes the options, and a static line holds them equal to `WIDTHS` and to `GRID_WIDTHS`.
- `site.js` (`width()`) writes `data-width` and an inline `--site-width: <n>px` on the root, stores `{ width: n }`, and refolds the bar. Full removes both and stores nothing. A stored value that is not an option is treated as Full.
- `site.css`: `html[data-width] { inline-size: min(var(--site-width), 100%); margin-inline: auto }`. The root is the container `site-page`, so the page padding's query and the sheet parts' queries all see that width, and `fold()` measures the bar at it. The grid overlay takes the same width and is centred.
- To show where the page ends, the window around it takes the bench role and the page's edge gets a hairline of the edge role, drawn as an outline on `body` so it adds no width.
- The canvas takes the root's ground, which `reset.css` sets unlayered, so the bench rule is `!important` inside `@layer site`. No length literal is involved.

**Tier: not built.** The tier tokens, `ui-tier` and the Three tiers story show that a tier does two things: it adds a text step (+2 or +4px) and it sets `--tier`. On the site, neither can be applied truthfully.
- **Page-wide.** A tiered article folds its label (12F grows), as the showcase found. The site already puts Brand on Home's head body and Content on every story part, so a page tier would nest inside those. And the grid walk asserts that no tier reaches the page padding.
- **Specimens only.** Each exhibit carries an inline `font-size`, which beats `.tier-*`'s `font-size`. A class alone would therefore apply the multiplier without the text step, which is half a tier. Applying the step as well would make every caption ("14px") false.
- **What a tier would change.** Beyond the step, `--tier` reaches only `--section-gap` (`ui-stack gap="section"`), `--page-margin` (popup and dialog caps) and the display roles. `--tier-inner` is `max(1, tier / 2)`, which is 1 in all three tiers, so no surface padding changes. On a specimen, a Tier control would be a second Text size.
- The Three tiers story already shows the same block in each tier, side by side, with its figures.

**Proof.** Each line was red on the tree before the feature (7645baa source, built), in Chromium, Firefox and WebKit, and green after.
- Static: "Settings' Width offers Full and 1280, 768, 380px" was red with "no ui-select[data-site="width"]". A fixture line holds that it catches a width with no option, a width outside `GRID_WIDTHS` and a missing select.
- "the Width setting" (wiring) was red because the select was missing. It runs from empty storage in a window 400px wider than the widest width. It checks:
  - each width picked (380px and Full by the keyboard: End then Enter, Home then Enter) makes the root exactly that wide and centred;
  - the bar folds as a window of that width folds it;
  - the grid overlay lies on the page;
  - the select and storage agree, and a reload keeps the width;
  - Full gives the window's width back and stores nothing.
- "with Settings' Width at 1280, 768, 380px in a 2000px window …" was red ("the root is 2000px wide after a load with the width stored"). It restores each width from storage, then reruns `gridWalk` on `GRID_PAGES` and `barWalk` on four pages: 951 elements, 42 page views per engine.
  - The walks were changed to measure in the page's own box: the root's rect, its left edge `x0` and its width, in place of the window's `clientWidth`. The sideways-scroll tests still read the window.
  - The default walk's tally is unchanged at 7199 elements in 1934 parts and 290 page views, the same before and after the change, in all three engines.
- Mutation, with the feature present: the page query `@container site-page` was turned into `@media`, and the overlay's width rule was dropped.
  - The Width walk line went red in three engines ("at Width 768px: the page's padding … is 20, 20, 20px, the compact step is 10px").
  - The Width wiring line went red ("the grid overlay runs 0..1680, the page 456..1224").
  - The default walk also went red at 1024px, because a media query's `em` is 16px. This mutation is not pure for that line.
  - Restored and rebuilt.
- A second mutation: the stored width was not restored on load (the select still showed it). The Width wiring line went red on its reload assertions, and the Width walk line on "the root is 2000px wide", in three engines. Restored.

**Seen in screenshots.** Taken in a 1280×800 window on `#/components/button`, light and dark, at Full, 1280, 768 and 380px, plus the popover open at 380: 30 images over three engines. I read 9 of them:
- Chromium: light 1280, 768 and 380; dark Full; dark 380 with the popover.
- Firefox: light 380 with the popover; dark 768.
- WebKit: light 380; dark 768.

What they show:
- Chromium light at 1280 looks like Chromium dark at Full, apart from the scheme.
- At 768 the page is a centred column on the bench ground, with a hairline edge. The bar stays on one line, the sheet folds its labels above their bodies, and the specimens sit three to a row. Firefox and WebKit dark looked the same as each other.
- At 380 the bar folds (the wordmark, Settings and the version on one line, the tabs below) and the specimens sit one to a row. The popover opens under the tab row (Chromium and Firefox read).
- The bench outside the page reads lighter than the page's paper in both schemes.
- Copy sits on its code block's top rule at 768, as it does at 1280 in the same run. No image of the tree before was compared.
- The files were kept in the session's scratchpad (Q20).

## 2. Three faults

**a. The popover covered the tabs at 400px (built).** `.site-bar` is now a named anchor, `--site-bar`. While the bar is folded (`html:has(.site-bar[data-fold])`), the popover's `top` is `anchor(--site-bar bottom)`.
- The popover keeps its `position-area` under Settings, and an inset's `anchor()` is measured in that area. So the inline side is placed as before: its right edge on Settings', and at 320px slid to the window's edge.
- The inset takes that room from the area, so the popover's cap shrinks with it. While folded, the public `--popover-max-height` is `calc(100% - var(--site-bar-block-size, 0px))`: the area less the bar's height. `site.js` measures that height in `fold()`, as it already measures the fold, and writes it on the root.
- A first build used `anchor-size(--site-bar height)` for the cap. It placed the popover the same way in all three engines, but in WebKit a press on a control scrolled into the popover reset its scroll on pointerdown, so the press landed elsewhere. "the narrow page" line went red in WebKit ("null is not an object (evaluating 'i.scrollHeight')": Show everything was not pressed).
- Probes isolated the cause: with the anchor inset and a fixed cap the press works, and with the `anchor-size()` cap alone it fails. The measured height works in all three engines.
- Without the cap, at 22px text the popover ran past the window bottom in Chromium and WebKit (Tune out of reach), and Firefox slid it back over the tabs.
- Probed in three engines with the cap:
  - at 14px text: at 380 and 400px the top is 85, under the tab row's 79; at 320px it is 135, under 129;
  - at 22px text: at 380px the popover runs 309..696 (tabs end at 295), at 320px 407..696 (tabs end at 393), and Tune is reached by scrolling inside it.
- Proof, two lines:
  - The placement line now runs at 320, 380, 400 and 1340px and asserts that a folded bar's popover starts under the tab row. It was red at 320, 380 and 400 in three engines ("starts at 44.5 and covers the tab row (49..79)").
  - The popover's fit line, at 320 and 380px with 14 and 22px text, now also asserts the block axis: under the folded tab row, inside the window, Tune reachable. Before the cap it was red at 22px: Chromium and WebKit "ends at 1083, past the window's 800; Tune … out of reach"; Firefox "starts at 124, over the tab row (135..393)".
  - Both are green after.

**b. The heading's ring after Back and Forward (built).** A navigation now uses input from since the last navigation only.
- `cause()` reads the key flag and clears it on every `hashchange`, whether or not a page is shown. It also clears it when a pick in "Show everything" refocuses the page already shown.
- A navigation with no input in the page, such as the browser's Back or Forward button, therefore draws no ring, every time, as after a pointer.
- Chosen over the navigation's own cause because a hashchange carries no cause, and because a key shortcut for Back (for example Alt+Left) reaches the page as a keydown before it navigates, so it still rings. That is not verified (see below).
- Proof: a new line, "the h1 after Back and Forward": Enter on Patterns (ring), Back (none), Forward (none), a click on Blocks (none), Back (none), then Shift and Forward (ring). It was red in three engines ("then Back, with no input since: … outline solid; expected none", and the same for Forward) and is green now. The existing "focused h1" line stays green.

**c. The ring touches the summary (not built: a plan defect).** `tokens/` holds only the shorthand `--focus-ring: 2px solid var(--accent-8)`. There is no token for the ring's width or offset. Measured at 1280px: the h1's box ends at the summary's top (126 and 126), and the 2px outline lies over the summary's line box, just above its glyphs.
- A positive `outline-offset` moves the ring toward the summary.
- An inset ring (a negative offset) needs the ring's width as a number and would cross the h1's own glyphs at the sides.
- Room by a gap moves the summary down by a length that no token names as the ring's.
- Every way out needs either a token (`tokens/`, out of scope) or a length literal in `site.css`, which the rules refuse. Nothing was changed.

## Picks, not confirmed

- The names `WIDTHS`, `data-site="width"`, `name="width"`, `data-width`, `--site-width`, `--site-bar` (anchor), `--site-bar-block-size` (the measured bar height), and the storage key `width`.
- The widths 1280, 768 and 380, widest first, and Full first in the list.
- A width wider than the window is as wide as the window (`min(…, 100%)`), with no message.
- The page is centred. The window around it takes the bench ground (an `!important` rule in `@layer site`), and the page's edge is an edge-role hairline (an outline on `body`).
- The dialogs and popovers (top layer) keep the window's width, not the page's.
- The popover moves under the bar's last line only while the bar is folded. Unfolded, it stays under Settings. While folded, its cap gives up the bar's whole height, which is a little more than the room the inset takes.
- A navigation with no input in the page draws no ring.
- Tier is not built (above).
- Every visible word added, verbatim: "Width", "Full", "1280px", "768px", "380px".

## Found, not changed

- `ui-popover`'s `--_popover-max-width` and the toast's and preview's caps read `100vw`, so under a Width they are capped by the window, not the page.
- `site.js`'s `BASE` reads `Math.round(…)` of the root's font size. That was there before.

## The check

On the final tree: `npm run build`, then `node scripts/check.mjs --static` exits 0 (402 passes, no FAIL, no skip). `npm run check` exits 0 with 6761 passes: Chromium 2120, Firefox 2119, WebKit 2119, and no skip. The site's `time` lines: Chromium 127.8s, Firefox 77.6s, WebKit 130.5s. The one `stale` line is the site, whose source changed: "republish it, then set published: "782b6885c061874e" in docs/registry.ts". The registry was not touched.

The last `--only site` run before it, on the same sources, had one FAIL: "webkit: site: the room beside the rows ran to its end" (a click on Show everything at 2800px with 22px text timed out waiting for the locator). It was not reproduced by a probe repeated eight times on the built file, nor in the full check. Recorded as seen once.

## Not verified

- That Alt+Left, or Cmd+[ in Safari, reaches the page as a keydown in each engine. Playwright's keys do not navigate the browser.
- A real Back or Forward button press by a person, screen readers, touch, and a window with classic scrollbars, where the root's box and the overlay's fixed box might differ.
- Fonts: the check answers Google Fonts with an empty sheet, so the screenshots use the fallback face.
- `anchor()` in an inset together with `position-area`, at the engine floor (Chrome 129, Firefox 147, Safari 26). Only the current engines ran.
- Whether WebKit's scroll reset under an `anchor-size()` max height also hits a kit popup that sets one. None does today, as far as I read. The cause in WebKit was not found, only isolated.
- 21 of the 30 screenshots were not read.
- The red run's `serve: the root answers with the site` FAIL came from my editing `site/` while that run was going. It is not a fault of the tree.
