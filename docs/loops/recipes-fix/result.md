# recipes-fix: result

Cause. A badge or kbd was `inline-flex; vertical-align: middle` and 24px (--nested-height) tall in a line of 20px at F = 14: the engine aligned its middle at baseline + half the x-height, so the line grew by an engine-dependent fraction. Table cells inherited the body's line height as px, so a row did not follow the F of a `.scope`.

Fix.
- badge.css, kbd.css: `vertical-align: top` and `margin-block: (line-box - height) / 2`, with a new property `--recipe-<id>-line-box` (default `--line-body`, fallback `calc(24em / 14)`). The margin box is exactly one line, so the line stays one line and the element is centred in it.
- table.css: cells set `line-height` from `--recipe-table-line-height` (default `--line-body`, fallback 1.5em), so a text row is `--line-body` + 2 `--margin` + the rule in a `.scope` as under a root.
- Manifests: the three new properties, `--line-body` in `tokens`. The table sentence at table.manifest.ts:37 is unchanged and now true.

Tests (kit/test/recipe-{badge,kbd,table}.test.js), at F = 10, 14, 22.
- badge, kbd: a line holding one is as tall as a plain line (`--line-body`), and the element is centred in it (exact).
- table: every body row, with a badge or not, is `--line-body` + 2 `--margin` + `--border`; a cell's line height is `--line-body`.
- table: the assertion "badge inside its cell" is replaced by a centring check. It allows the rule's width: engines put half a collapsed border in a cell differently (WebKit differs by 1px), so it is weaker than the line tests.

Red on the old CSS, in three engines: the table row tests (9), the badge line tests (9) and the kbd line tests (9) failed. Green after: `node scripts/check.mjs --only recipe-table,recipe-badge,recipe-kbd` exit 0, no FAIL, no skip; `npm run check:static` exit 0 (two `stale` lines, as before).

Found. Plain text in a `.scope` has the same fault the table had (a `p` there is the body's px line, 20 at every F): not changed. The line tests set `line-height: var(--line-body)` on their paragraphs for it.
