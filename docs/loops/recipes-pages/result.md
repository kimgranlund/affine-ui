# L8 recipes-pages: result

Built: four CSS-only recipes (no script), each `<id>.css`, `<id>.manifest.ts`, `kit/test/recipe-<id>.test.js`; registry lines between the `recipes-pages` markers; one suite.js line. Properties are `--recipe-<id>-*`, each default over a token with the 16px value in em as fallback.

- **table.table** (`table`): ruled rows `--border` in `--color-line`; cell padding `--margin` block, `--text-edge` inline; `th`/`td[data-figure]` end-aligned, `td[data-figure]` in `--font-mono` (fallback system mono) with `tabular-nums`; `th[aria-sort=ascending|descending]` gets a ▲ / ▼ in `--color-accent`, `--gutter` from the text, its text `--color-ink`; caption muted, `--row-gap` above the table. Tokens: border, gutter, margin, row-gap, text-edge. Colours: accent, ink, line, muted. 13 properties.
- **span.badge** (`span`): `--nested-height` tall, `--margin` inline, `--nested-radius`, `--text-label`, 500, `--border` edge. Neutral track/ink/line; `data-tone="accent"` tint/ink with accent edge; `data-tone="bad"` bench with bad text and edge. Serves as tag and count. 16 properties.
- **kbd.kbd** (`kbd`): ui-input's kbd values: nested height, margin, line border, nested radius, bench, muted, label size. 9 properties.
- **hr.separator** (`hr`): `--border` thick, `--color-line`; `[aria-orientation="vertical"]` is `--border` wide and stretches (`align-self: stretch`). 2 properties.

Tests (each recipe, 3 engines): geometry at 10, 14, 22 px against token probes; light and dark (colour read in a `color-scheme` wrapper, and proved to differ in the other scheme); a public property on an ancestor.

Proof: `npm run check:static` exit 0 ("all checks passed"). `node scripts/check.mjs --only recipe-table,recipe-badge,recipe-kbd,recipe-separator` exit 0, 0 FAIL, 0 skip, 32 lines in each of chromium, firefox, webkit (6 tests per recipe, plus its headless line, 12 headless lines in all). `npm run validate` on each example: 0 errors. Red once per recipe, then restored (cmp clean): table figure `text-align: end` to `start`; badge `height: auto`; kbd `padding-inline: 0`; separator `background: red`. Each failed in all three engines in the lines that measure it.

Questions (no token, so not picked):
1. Caret glyphs ▲ ▼ are text characters in the font, so their size is the heading's, not a token. A drawn caret would need a length.
2. `th[aria-sort="none"]` shows no caret (no glyph for "sortable"). Say if a ↕ is wanted.
3. Table has no row hover or selected tint and no top rule on the first row; none asked.
4. Colour pair added: ink on tint (badge accent) and bad on bench (badge bad); the colour manifest's `contrast` pairs are the orchestrator's fold. Badge neutral is ink on track.

Gaps: `RecipeManifest` has `example` only, no counter-examples, so there is no counter-example to fail for its rule; the validator knows no rule about these native tags. A vertical separator needs a flex or grid row (manifest note). The line-height `1` of the badge is a unitless number with a property.
