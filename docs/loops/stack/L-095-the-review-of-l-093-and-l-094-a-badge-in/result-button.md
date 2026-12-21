# L-095, group A: the button's badge line and its focus ring

Status: record.

The review of L-093 and L-094 had two blocking findings on `ui-button`. Both are fixed in `kit/components/button/button.css` alone. Each has a test in `kit/test/button.test.js` that was red first.

## 1. A badge, a key or a spinner in the label sits off centre

### Cause

- An md button's line was `line-height: 1`, F tall, centred by `align-content`.
- The badge and kbd patterns are inline-flex boxes with `vertical-align: top`. Their margins make each one a body line tall, which is taller than F.
- So the line box grew below the text. The text and a floated start icon, which is one line tall at the line's top, rode high.

Measured on L-094 with the patterns linked:

| What | 10px | 14px | 22px |
|---|---|---|---|
| Text beside a badge or kbd | 1px high | 3 to 3.5px high | 7px high |
| Start icon's glyph | 1px high | 3px high | 7px high |
| Text beside a spinner | 1.5px low | 2.75 to 3.1px low | 6 to 6.5px low |
| Text beside an avatar | 0.3 to 1px high | 0.6 to 0.8px high | 1.3 to 1.8px high |

### Fix

- **The strut.** The two ends' pseudo-elements set the line, H less two borders: `line-height: calc(var(--_button-height) - 2 * var(--_button-border-width))` on `::before` and `::after`.
  - Both pseudo-elements are now on every md button. An end that holds an icon keeps its pseudo-element at no width (`padding-inline: 0`, where it was `content: none`).
  - The text keeps its own line height and is centred on the struts by their half-leading.
  - The button's computed `line-height` stays `--button-line-height`, 1. An earlier try that set it on the button failed `kit/test/tokens.test.js:184` ("ui-button's own line height (1, in @layer kit) beats the scope's line"), which is outside this group's files.
- **Icons and spinners.** An icon, and now a spinner, is as tall as that line (`height: calc(H - 2B)`, where it was `1lh`), so each draws centred. The lone-icon rule sets the same height.
- **Badges and keys.** A `span.badge` or `kbd.kbd` directly inside is set `vertical-align: top; margin-block: 0; position: relative; top: 50%; translate: 0 -50%`.
  - This moves it half the line down and half its own height up, which moves no other box.
  - It is also set `display: inline-flex`, as its pattern sets it, so one whose pattern stylesheet is missing moves whole. As a plain inline span it would move half a line down, and L-093's test caught that.
  - A `[hidden]` guard keeps a hidden one hidden.
- **Size sm** is not touched: it is a flex box.

### Not taken

- **`vertical-align: middle`.** It centres a box on the baseline plus half the x-height, not on the text's centre. A `<b>` or `<em>` with it sat 2.3px low at 22px.
- **Setting the patterns' `--pattern-badge-line-box` and `--pattern-kbd-line-box`.** This was exact, but `check` refuses a component that declares another item's public name.

### Measured after the fix

By probe in Chromium, Firefox and WebKit at 10, 14 and 22px:

- The text, each glyph and each badge, key and spinner box are on H / 2. Where Chromium measures -0.5px, its text box is a pixel short.
- `<b>` and plain text are where they were, and the widths are unchanged.
- Every `ui-button` on the demo and its shell page (50) has the same box, text and glyph place as on L-094, in each engine (the reviewer's `demo-diff.mjs`).
- In the reviewer's 336-case geometry probe (`btn-geo.mjs`), only 24 rows changed, the same 24 in each engine:
  - 12 spinner rows: the text is now on H / 2.
  - 12 avatar rows: the text is on H / 2, and the avatar is 1px lower.

### Proof

The new test is "geometry at 10, 14 and 22px: a badge, a key or a spinner in the label keeps the text, each glyph and itself on H / 2".

- It links `badge.css` and `kbd.css` in its own mounted markup, waits for them, and holds that they apply (computed `display` is `inline-flex`).
- It holds eight labels: a badge, a kbd, start and end icons with them, two icons, a spinner, a badge first, and plain text. For each:
  - the button is H tall;
  - the pieces are as wide as the same markup in a span;
  - every text run, glyph and box is within 0.5px of H / 2.
- A plain text label sits exactly as in a twin with `line-height: 1`, which is L-094's line.
- A hidden badge and kbd are `display: none`.

## 2. An end-icon button covered the next button's focus ring

### Cause

Since L-094 a button that holds an end icon is `position: relative`. It paints in the positioned layer, above the outline of an unpositioned focused neighbour.

### Fix

- **The raise.** A focused button is `position: relative; z-index: 1` only when a neighbour holds an end icon: `:is(:has(+ ui-button:not([size="sm"]):state(icon-end)), ui-button:not([size="sm"]):state(icon-end) + *)`.
- **No offset**, so its box does not move; the test holds that.
- **Why not raise every focused button,** as the brief suggested. A probe showed a focused button, scrolled under a sticky `z-index: 1` bar (the site's header is one), painting over the bar in Chromium. With the narrowed rule it stays under the bar in the three engines: see `shots/button-sticky-bar-focused-14px-*.png`.

### Proof

The new test is "a focused button's ring is drawn over a neighbour with an end icon, in a join and a flex row, in ltr and rtl". It runs at 14 and 22px over eight rows:

- end-icon neighbours on both sides, in an ltr join, an rtl join and a flex row;
- an end-icon neighbour before only, in ltr and in rtl;
- an end-icon neighbour after only;
- start-icon neighbours;
- the end-icon button itself focused.

How it reads the paint:

- Focus comes by a trusted Tab.
- The harness has no pixel read, so the test uses the engine's own hit test. For each positioned neighbour that `ringOverlaps`, it adds a probe over the ring's band, a child of the focused button, `position: fixed; z-index: -1`. `elementFromPoint` there must return the probe.
- The probe is above a neighbour only when the focused button is a raised stacking context, and under every neighbour otherwise.
- **It is not a pixel read.** It models the ring as covered by any positioned neighbour unless the button is raised.
- **Not read: unpositioned neighbours.** The ring is drawn after them, as the screenshots of L-094's base show. An unpositioned float as the probe would model the ring's own layer better, but Chromium and Firefox do not hit-test a float outside its block.
- **Backed by pixels.** The reviewer's `ring.mjs` strip hashes after the fix are equal for end-icon neighbours (f1) and for the base-like start-icon row (f2, start side) in each engine. Screenshots are in `shots/button-ring-*-final-*.png`.

## Mutations, each red then reverted

Each mutation was run on the suite page for the button file, through a Playwright runner outside `check` (`?only=button`), in Chromium, Firefox and WebKit. All eleven were red in all three:

| Mutation | Red test |
|---|---|
| The struts' line-height dropped | Both geometry tests |
| An icon end's pseudo-element back to `content: none` (no strut) | The badge test |
| The lone icon's height dropped | L-093's geometry test |
| The spinner taken out of the height rule | The badge test |
| The badge and kbd centring rule dropped | The badge test |
| `display: inline-flex` dropped from that rule | L-093's geometry test |
| The `[hidden]` guard dropped | The badge test |
| The raise dropped | The ring test |
| `z-index: 1` alone dropped | The ring test |
| The raise for a previous end-icon neighbour alone dropped | The ring test |
| The raise for a next end-icon neighbour alone dropped | The ring test |

On L-094's CSS (rebuilt by mutation, with the first test version), both new tests were red in WebKit through the same runner. In Chromium and Firefox the first `check` run on L-094's CSS was red on both.

## Check

- **The whole kit suite** ran through the runner in Chromium (2,041 pass) and Firefox (2,041 pass). Each has one FAIL, `tokens/fonts.css … the pinned URL asked once`. That FAIL comes from the runner, whose `fontsAsked` stub returns nothing; `check` answers it itself.
- **WebKit's whole suite** timed out in the runner (no result in 590s) while the session was locked, the known locked-screen hang. The button file alone passes in WebKit there.
- **`check`.** `node scripts/check.mjs --only button,geometry,join,menubar,toggle-group` exits 1, with 599 passes: 72 Chromium lines and 72 Firefox lines. Its one FAIL is `webkit: the screen is unlocked, so its test mouse lands where it is sent`: the session is locked (`CGSSessionScreenIsLocked`), so `check` did not run WebKit.

## Left, and picks not confirmed

- **`ui-avatar`.** In the label it is H tall in an H − 2B line, under its own `vertical-align: middle`. It sits 1 to 2.8px low (1px lower than on L-094) and overflows the border. The text beside it is now centred.
- **Other atomic inline boxes a page writes** (an `img`, an `inline-block` span) keep their own alignment. The text stays centred while they fit in the line.
- **`<code>`** keeps baseline alignment in its own font; its box reads 0.5 to 1.2px off H / 2, as before.
- **A button whose height a page makes indefinite.** `top: 50%` then resolves to nothing while `translate: -50%` stays, so a badge or key sits half its own height high.
- **The badge and kbd selectors.** The button's stylesheet names the patterns' selectors (`span.badge`, `kbd.kbd`).
- **A focused button beside an end-icon button paints over a sticky bar or panel** at `z-index: 1` earlier in the page, as any end-icon button already paints over unpositioned content since L-094.
- **Focus makes such a button `position: relative`.** While focused it is the containing block for an absolutely placed child, such as a visually hidden label.
- **Two manifest sentences are new,** both the builder's:
  - the `--button-line-height` note;
  - "A focused button beside one that holds an end icon is raised over it, so its focus ring is drawn whole, in a join or a row." in `behaviour`.
- **The behaviour sentence at line 113** is the brief's own words.
- **Picks:** the struts, inline-flex, the `[hidden]` guard, centring by `top` and `translate`, and raising only beside an end icon.
