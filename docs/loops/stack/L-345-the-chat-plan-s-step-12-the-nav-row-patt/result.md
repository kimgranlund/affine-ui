# L-345: the nav row pattern, a.nav-item

Built: `kit/patterns/nav-item/` (css, manifest), the registry line, `kit/test/pattern-nav-item.test.js` and its place in `kit/test/suite.js`.

## Insets (D112), as a listbox's option sits
- An empty end: one margin, `--margin` (property `--pattern-nav-item-end-width`), on the label's start (no icon) and end (no meta) and on the meta's end.
- The icon: a cell as wide as the row is tall, `--control-height` (`--pattern-nav-item-cell-width`); the label's text starts at H.
- The radius reads `--control-radius`; hover and press `--color-hover`, `--color-press`; current `--color-tint` (D113). No new constant.

## Rail
The sidebar's `data-rail="hide"` rule reaches the label and meta (the author writes it on both). It does not make the row a square: the rail's body is wider than H, so the pattern has one `@container shell-app-sidebar (width < 8em)` rule setting the row's width to H and the label's and meta's padding to 0 (the sidebar's own `padding: 0` loses to the part's padding on specificity).

## Focus
The brief says the ring sits inside the box; the check "every focus ring's outline-offset is 0 by default (D66)" refuses a negative default. Built at 0px (property `--pattern-nav-item-focus-offset`); a scrolling nav pads itself as the sidebar's body does (patterns CLAUDE.md, 11).

## Measured centres (row, icon, label, meta, y in px; the same in Chromium and Firefox)
- 10px: H 14, 15 / 15 / 15 / 15
- 14px: H 30, 23 / 23 / 23 / 23
- 22px: H 62, 39 / 39 / 39 / 39
- Rail: a 14, 30, 62px square at 10, 14, 22px.

## Mutations (each in a `snapshot` copy, `--only pattern-nav-item`; WebKit owed, the screen is locked)
| Rule removed | Red (Chromium, Firefox) |
|---|---|
| the row's `height` | 1 each: the hidden-parts test (the row stays H tall) |
| the icon cell's `width` | 6 each (centres test at 3 sizes, plus the property checks) |
| the label's `text-overflow` | 3 each (ellipsis test) |
| the meta's `flex: none` (shrinks, min-width 0) | 4 each |
| `icon + label` start padding reset | 3 each (label starts at H) |
| the current ground | 2 each |
| hover adds a padding | 1 each (hover and press are only a ground) |
| hover outside `(hover: hover)` | 1 each |
| the focus ring | 1 each |
| the rail's width of H | 3 each (rail test at 3 sizes; first fixture was H + paddings wide and stayed green, so the test's rail is 6em) |
| the rail's padding reset | 2 each (14 and 22px) |
| `[hidden]` rules | 1 each |
| the row's `display: flex` | 6 each |

## Found
- `/blocks/composer` in the site check: "ui-icon drawn blank: stop": not from this layer (a stop icon the composer's L-333 added, not in `registerIcons`); red in Chromium and Firefox with L-345 alone.
- `kit/choices.ts`: no choice lists a page's places, so nothing was added; the "click" choice's `a native <a href>` stays. The vocabulary check needed no "nav row".
- Screenshots: `shots/nav-item-{10,14,22}px-{chromium,firefox}.png` (the icon's script is not loaded there, so the glyph is blank).
