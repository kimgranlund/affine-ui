# L-350 result: the code block pattern, `figure.code`

Built: `kit/patterns/code/` (css, manifest), `kit/core/copy.js` (`copyCode`), `kit/patterns/registry.ts`, `kit/test/pattern-code.test.js`, `kit/test/suite.js`. `scripts/check/packages.mjs` untouched: the manifest's `script` puts `copy.js` in the kit package, so no `CORE_PUBLIC` entry.

## Blocked outside scope: the site line

`node scripts/stack.mjs test L-350 --only pattern-code,site,pages` is red in Chromium and Firefox on one site line (WebKit owed, locked screen): "a mouse resting on a row ... shows its preview": `#/components/grid: the list draws 8 cell(s) after the names`, at 1280, 1600 and 2000px, Home and the modal.
- A snapshot of HEAD with L-350 stripped passes that line, so the new row causes it.
- Likely cause: one more pattern row moves the "middle" row onto `#/components/grid`. The grid's preview holds a `<table>` (`ui-grid > table.table`), and `drawnAfter` at `scripts/site-check.mjs:2236` counts `bi.querySelectorAll('table > thead > tr, table > tbody > tr:not([hidden])')` over the whole block-index, preview included. Fix: scope it to the list's own table. I did not confirm this by instrumenting the page.
- The file is outside L-350's scope; not touched.

## Measured centres (Chromium and Firefox, equal within 0.01px)

H = 4F - 26. Bar centre from the bar's top is H / 2; from the figure's border-box top add the 1px border. The label's and the button's centres equal the bar's; the label's text start equals the code's text start (border plus one text edge from the figure's edge); the button's end is one margin from the bar's end.

| F | H | bar, label, button centre (from the bar top) | from the figure top |
|---|---|---|---|
| 10px | 14 | 7 | 8 |
| 14px | 30 | 15 | 16 |
| 22px | 62 | 31 | 32 |

## Mutations (Chromium and Firefox; each run `check --only pattern-code` in a snapshot, counts of FAIL lines per engine)

Every one red in both: bar height (10, 10), label start inset (4, 4), button end inset (6, 6), bar centring (3, 3), pre padding (5, 5), pre scroll removed (3, 3), pre nowrap to pre-wrap (3, 3), figure `overflow: hidden` (3, 3), ring rule removed (5, 5), ring offset 3px (5, 5, plus 2 static lines), hidden rule removed (3, 3), mono face removed (5, 5), pre top border removed (3, 3), code isolate removed (1, 1), copyCode: no-code guard (1, 1), catch rethrows (2, 2), success flag removed (3, 3), phrase branches swapped (3, 3), text source (1, 1), `await announce` removed (3, 3), locale lookup (1, 1). Mutating `overflow-x: auto; overflow-y: hidden` to `visible; hidden` is equivalent (computes to auto): the pre scroll mutation removes both. Package file-set: with `kit/core/copy.js` filtered out of `packagePlan` in a snapshot, `npm run check:static` fails "kit: it holds each of the 252 files the sources name" and the catalog's load-path line; unmutated, it exits 0. WebKit not run (locked screen).

## Picks for the user

- **Copy is a quiet small `ui-button`** with a copy icon and the word "Copy" (aria-label "Copy code"): its text says what it does, and it brings the kit's ring, hover and press. The kit's icon-only button would need a tooltip.
- **The ring is on the pre's edge (D66, offset 0)**; nothing clips it. It reaches past the figure's border box by its width less the border (1px at 2px). The brief's "drawn whole in the figure" read as "not clipped"; set `--pattern-code-focus-offset` to -2px to draw it inside.
- **The name is `aria-labelledby` the label** (the test proves the label text; the figure's caption would add "Copy").
- **`span.tag` is the avoid's `instead`** for a word of code in prose (D152 names inline `code`, which is no kit pattern).
- **Code stays left to right under rtl** (`direction: ltr; unicode-bidi: isolate` on `code`), the pre starting at the inline start with the label, so right-aligned and ragged under rtl; without it punctuation scrambles.
- **The "long line" example is about 125 characters**, not longer: the site's specimen check refuses any specimen whose part scrolls more than the whole line shows (`scripts/site-check.mjs`, "from 1280px up no specimen is wider than the whole line"). The test proves the scroll with a longer line. The focus example hides its bar so the first tab stop is the pre.
- No highlighter, no new constant; the button's wiring is the page's one call.

Screenshots: `docs/loops/stack/shots/code-<F>px-<ltr|rtl>-<chromium|firefox>.png` (a fixture of three blocks on the kit's CSS: plain, a long line with focus, spans). Read: bar and rule exact, label and code on one line, Copy at the end, the ring whole on the pre's edge, rtl mirrors the bar and aligns the code to the start.
