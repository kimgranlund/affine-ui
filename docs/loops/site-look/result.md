# site-look: result

Looked at in Chromium (Playwright) in a host frame styled `:root{color-scheme:light} body{margin:0;background:#fff;color:#000}`, every request but the file aborted: Home, the grid, button, select, radio-group, `table.index`, `dialog.dialog`, `block-jig`, `shell-app` and Control at 1200 and 380px, light and dark, 14 and 22px text. Before and after shots are in the session's scratchpad (`site-look/before-*`, `after-*`, `after380-*`, `walk-*`). The before shots ran with the network open; the after shots ran with it cut, the fonts too.

## Seen, and changed
1. **Tables squeezed, words and figures broken letter by letter.** `index.css` set `overflow-wrap: anywhere` on every cell, so each column's least width was one glyph. Recipe changed: a text cell wraps between words only; a head cell and a figure cell never wrap. A word wider than its column now widens the table, which scrolls inside the sheet's body. Tell the index-block lane: the recipe now widens on a long word. A heading marked `data-prose` holds its column to at least `--shell-sidebar-width` (new property `--recipe-index-prose-min-width`, and an example that shows it), so at 380px a table scrolls instead of stacking one word a line. Its break shown: an empty rule fails at 10, 14 and 22px. The manifest got a note, and `recipe-index.test.js` got an assertion and a test. Break shown: putting `anywhere` back fails it in three engines.
2. **Tables held to one measure (616px at 14px) with 1200px to fill.** Recipe changed: `sheet.css` gained `[data-part=part][data-wide]`. The label column, the gutter and the fold stay, and the body runs to the sheet's end. The manifest and `recipe-sheet.test.js` say so. Break shown: an empty rule fails "the wide body ends at the part" in three engines. The site marks every table part and the grid wide. Prose (Use, Notes, specimens) stays in the measure.
3. **Dark: the h1 and the Use text were black on dark paper.** The frame's `body{color:#000}` is inherited, and `tokens/reset.css` colours `:root` only. The main checkout's `reset.css` has no body fix either. `site.css` now sets `shell-app { color: var(--color-ink) }`.
4. **The focused h1 drew a ring across the page.** It is now `fit-content`, so the ring is around the words. It has no ring on a mouse or script focus. It still takes focus, and the check line still passes.
5. **Markup against the recipes.** In `pages.mjs`:
   - The table is `table.index` only; it was also `.table`, a second recipe on the same element.
   - A figure cell is `td[data-figure]`; the `data-part="figure"` beside it was read by nothing.
   - Each table label carries `span.count` of its rows, except Accessibility and Uses, which always hold one row. So does the grid's label.
   - The story's `figure` part is now the caption it is in the recipe, after the specimens. Before, it wrapped them and made them muted and label size.
   - Code (a block's example, the dialog and drawer examples, the story's formula) is `section.story > pre[data-part=code]`, with `tabindex="0"` and a name, as the story manifest asks. It was an unstyled `pre` with a `code` element that reset the face.
6. **Icons.** Checked on all 60 routes with the network cut: 35 named icons drawn, no request to jsDelivr. `site.js` registers the 11 Phosphor bold icons the specimens name (download, envelope-simple, file, globe, info, magnifying-glass, plus, ruler, trash, tray, user). Their path data was fetched once with curl from the pinned jsDelivr source and is kept as `ui-icon` keeps it. With the network cut, every `ui-icon[name]` on the walked pages draws.
7. **Bare `code` used the browser's generic monospace**, a serifed face at a smaller size. In `site.css` it is now `--font-mono`. That rule and the link rule leave specimens alone, because `@layer site` beats a recipe's own link colour (the breadcrumb's).
8. `site/CLAUDE.md` now says all of this.

## Picks (not confirmed)
- The import in `site.js` is `affine-ui/components/icon/icon.js`, the package's own name. It is the one specifier that resolves both in the build's stdin bundle (resolved from the repo root) and in the layer check (resolved from `site/`).
- Links are ink and underlined, not the browser's blue. No colour role is measured for link text.
- A count beside each table label, so a table's name reads "Settings 7". The attributes are named `data-wide` and `data-prose`. The prose floor is one sidebar.

## Still wrong, or not done
- Status is empty for recipes, blocks, shells and token groups: their manifests have no `status`. The check derives `''` for them too.
- A label with a count wraps under its column when the label is long: "PROPERTIES" and "22" at 14px, and every label at 10px, whose label column is 56px.
- A shell's empty Uses table shows one row of two empty cells (the model's row).
- Long token names in the Name column break at their hyphens.
- Examples shown as code are one long line that scrolls.
- Not looked at in Firefox or WebKit by eye, and not after real fonts load. The site lines passed in three engines.
- An icon added to a specimen later loads from the CDN until it is added to `site.js`. No check line catches it.
