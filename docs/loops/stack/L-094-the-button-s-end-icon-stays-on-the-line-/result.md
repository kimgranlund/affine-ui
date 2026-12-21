# L-094: the button's end icon stays on the line when the label is wider than a set width

Status: done.

Asked: "fix the end icon drop on wide labels" (the regression L-093 recorded).

- **Cause:** L-093 floated an md button's end icon to its end. A float that comes after the line's content can sit beside it only if there is room; under `white-space: nowrap` a label wider than a set width leaves none, so the icon dropped below the line.
- **Fix:** while `:state(icon-end)`, the button is `position: relative` with its end cell as its own end padding (H − B), and the last icon is absolutely placed in that cell (`inset-block: 0; inset-inline-end: 0`), its glyph centred on H / 2 as before. A label too wide runs on under the cell. The start icon still floats: it comes first, so it always has room. One icon alone is unchanged (static, no end padding, by `:has()`).
- **Marking:** `button.js` skips an absolute child when it decides which edge holds an icon; the last `ui-icon` now counts while the button is `:state(icon-end)`, so the state does not unset itself.
- **Proof:** a new test (10, 14 and 22px; ltr, rtl, two icons, and a set width with room) reads the state, the height H, the icon's cell H − B at its end inside the border and the glyph on H / 2. It was red in Chromium, Firefox and WebKit on L-093's CSS and is green with the fix; `--only button,geometry`: 506 passes, 0 FAIL.
- **Left:** a label wider than its set width is drawn under the end icon; the kit sets no ellipsis. A page's own absolute `ui-icon` placed last, while the state is set, counts as the end icon.
