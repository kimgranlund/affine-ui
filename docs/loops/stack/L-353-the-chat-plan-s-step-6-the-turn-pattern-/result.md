# L-353 result: the turn pattern, article.turn

Built: `kit/patterns/turn/turn.css`, `turn.manifest.ts`, the registry line, `kit/test/pattern-turn.test.js` and its line in `kit/test/suite.js`.

## How the avatar's centre is the first line's centre
The avatar is H tall (`ui-avatar` default); the body's line is one `--line-body` step (text-body + leading = S at the default). An agent's body starts `(H - line) / 2` lower (`padding-block-start`, no negative margin), so its first line box centres on H / 2, the avatar's centre. At 10, 14 and 22px that padding is 1, 5 and 13px (H = 14, 30, 62; S = 12, 20, 36), all whole. The body sets its own `line-height` from `--line-body`, so the first line is that step. The test measures the line box with a probe as tall as the line, aligned to the line top, and compares centres to 0.01px in three sizes, ltr and rtl, long and short text.

## Measured (the test asserts each to 0.01px, Chromium and Firefox)
- The measure is 44F: 440, 616, 968px at 10, 14, 22px. A long person's body and a long agent's body are exactly one measure wide; a short person's body is its text plus 2 x (surface padding), flush to the inline end (the right in ltr, the left in rtl).
- Agent: avatar H square at the turn's inline start; body one `--row-gap` after it; actions start at the body's inline start, under it. Person: actions' last button ends at the body's inline end.
- A 24F-wide container with an unbroken word: the turn, the body and the word stay inside; the container does not scroll.

## Mutations (each rule removed in a snapshot copy; red in Chromium and Firefox unless said)
- body `max-inline-size: min(100%, measure)`: red (width, measure, property tests).
- avatar `padding-block-start`: red (centre, rtl centre).
- person `justify-self: end` on the body: red (width, rtl).
- `overflow-wrap: anywhere`: red in both (first run with a URL as the word was red in Chromium only, Firefox breaks after a slash; the word is now an unbroken one).
- column `minmax(0, 1fr)`: red (width, wrap).
- person surface (radius, ground): red (width test).
- person actions `justify-self: end` and agent actions `justify-self: start`: red (first run with the row stretched passed; the test now measures the last and first button).
- `column-gap`: red (gap, centre, property test).
- `[hidden]` rule: red.
- Three rules I wrote first were green when removed, so I deleted them: `inline-size: max-content` on the body (a grid item with `justify-self` is already fit-content), `min-inline-size: 0` on the body and on the turn, and `max-inline-size: 100%` on the turn (`overflow-wrap: anywhere` and the 1fr track already hold the width).

## Picks, for the user
- The avatar-to-body gap is `--row-gap` (2M, D7: things side by side; it equals D112's text edge). The brief named `--gutter` (M) or `--gap` (no such token); M looked tight beside a control-tall avatar. `--gutter` is one property away (`--pattern-turn-gap`).
- The body gap is `--group-gap`; a person's padding is `--surface-padding` less the border, as a card's.
- The manifest's avoid for a comment thread names `div.item` and says no thread pattern exists.
- The second action example is "Edit" (`pencil-simple`): the site registers no retry icon, and a page may not add one outside this scope.

## Not run
WebKit: `stack.mjs test` reports it owed to the batch. A `check.mjs --only` in a copy printed a WebKit "screen is unlocked" FAIL line each time (the mouse probe, not this test); the batch owes WebKit's pass. No screenshot was taken: the site's `/patterns/turn` page passes the site check at its widths.
