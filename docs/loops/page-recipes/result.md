# Page recipes (L4): result

Seven recipes, each `<id>.css`, `<id>.manifest.ts`, `kit/test/recipe-<id>.test.js`; registry lines between the `pages:` markers, seven names in `suite.js`. `site/pages.mjs` was not in the tree, so the markup below is the contract the manifests state.
Lengths are tested at 10, 14 and 22px against the tokens; rules and colours as computed values in both schemes; `hidden`; no shadow; a frame without the token files at 16px. Each group was shown red by one mutation of the stylesheet.

- **index** `table.index`: native `caption`, `thead`, `tbody` (no `data-part`). Row = `--control-height` exactly (tested for text, tag, count, status and head rows): a cell is `--line-body` between `--margin` above and `--margin` less the border below, border-collapse separate. Head cells set their own size, so they have their own padding and line-height properties. `--recipe-index-edge-padding` (0) is the flush first/last cell, so a page can inset it. A body `th` is a row header drawn as a td. Sort mark: arrow `↑`/`↓` in ink (not accent). Row hover tints every cell; the tint ends at the text because the outer cells are flush. A rule under every row, the last too.
- **tag** `span.tag`: as the plan; transparent fill, ink text, `--color-edge` border. Margin makes its box one body line (as `span.badge`), tested at heights other than the line.
- **count** `span.count`: as the plan; muted text, `--color-edge` border, padding `--margin` (not in the plan: a figure of three digits touches the edge without it). Min width is the height, so it is a circle only when the figure is narrow; at 22px one digit is wider than tall.
- **status** `span.status[data-status]`: the circle is generated (`::before`, a no-break space after it, alternative text empty); no length. Stable (or no value, or another value) is muted in word and circle; experimental is an accent circle and an **ink** word.
- **grid** `ul.grid`: columns `repeat(auto-fill, minmax(min(--shell-sidebar-width, 100%), 1fr))`. Rules are cell borders (end and bottom) and the list's top and start, **not** the gap over the line colour: a last row with fewer cells would show solid blocks of the line colour. Content margins of a cell are zeroed so the gap is the only space.
- **story** `section.story`: parts `lede`, `figure`, `formula`, `code` as `data-part` direct children, gap `--surface-padding`. Lede at `--text-title`, `max-width` the measure. Formula padded on all sides, rule at the start only, scrolls sideways. Code on the bench, `--color-edge`, `--surface-radius`, scrolls sideways. Fallbacks over each part's size at 16px (18, 24, 14). Lede and formula inherit the page colour.
- **specimens** `div.specimens`: parts `specimen` (any element, `data-part`) and, first inside it, a `figcaption` or `[data-part="caption"]` (mono, muted, label size). The rule is **above** each specimen (a rule between neighbours would show at the start of every wrapped row); padded `--surface-padding` on all sides, which keeps a flush control's whole ring at both ends of the scroll (tested start and scrolled end in three engines); the caption gap is `--field-gap` on the specimen's own grid.

## Colour pairs the colour manifest does not list (APCA Lc, light / dark)
- accent on paper: the status circle and the formula rule, 19 / 42. Decoration; the word carries the status.
- muted on tint: a stable status word or a count in a hovered row, 62 / 51 (the dark one is under 60, the threshold for other text).
- tint on paper (the hover fill, no text of its own): 12 / 8.
- edge on paper (tag, count and code borders): 22 / 11, the accepted D26 pair.
- Listed and used: ink on paper and tint, muted on paper and bench, line on paper, ink on bench.

## Found
- `[hidden]` rules on `status` and `index` bit nothing (they set no `display`), so they were removed; tag, count, grid, story and specimens need theirs and fail without.
- The suite page runs without `reset.css` in the harness: ink is inherited, so a test cannot read the lede's colour per scheme.
