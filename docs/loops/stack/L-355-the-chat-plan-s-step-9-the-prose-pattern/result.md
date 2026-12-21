# L-355: the prose pattern, `div.prose` (the chat plan's step 9)

Status: record.

Built: `kit/patterns/prose/` (CSS and manifest), the registry line, `kit/test/pattern-prose.test.js` and its line in `kit/test/suite.js`, a "words" option in `kit/choices.ts`, and an avoid on `ui-text`.

## Measured (Chromium and WebKit, `file://` page, tokens linked; the test asserts each to 0.01px in three engines)

| F | group gap | section gap | margin (item gap) | slot (list indent) | text edge (quote) |
|---|---|---|---|---|---|
| 10px | 7 | 12 | 1 | 12 | 2 |
| 14px | 15 | 20 | 5 | 20 | 10 |
| 22px | 31 | 36 | 13 | 36 | 26 |

Block to block (paragraph, list, quote, rule, paragraph): 7, 15, 31px. A heading's top: 12, 20, 36px; the block after a heading: 7, 15, 31px. A list item's left is one slot from the prose, a nested one two (the test). The first child's top and the last child's bottom equal the container's.

## Mutations (each rule removed alone, in a snapshot copy; red = failing tests in that engine)

All red in all three engines unless noted: reset margin, block gap, h3, h4 and h5/h6 section gap, h3 and h4 line, h3 and h4 size, h5/h6 rule, heading weight and colour, h6 muted, list indent, item gap, nested-list gap, quote padding, rule and muted colour, root `overflow-wrap`, root `max-inline-size`, scroll part `overflow-x`, the part's `overflow-wrap: normal`, link colour, underline and ring, scroll ring, inline code size, ground, padding, radius and `line-height: 0`, the `:not(pre)` guard, strong, rule height, hidden.
Counts of red tests per engine (Chromium, Firefox): gap 9, reset 6, h3-section 7, h4-section 6, h56-section 5, h3-line 6, h4-line 6, h-size 6, list-indent 6, item-gap 5, quote-pad 5, quote-rule 3, quote-muted 3, wrap 6, max-inline 3, scroll-x 5, scroll-wrap 1, link-color 5, link-underline 3, link-ring 5, scroll-ring 3, code-line 3, code-bg 5, code-size 6, code-pre 3, strong 5, h6-muted 3, nested-gap 3, hr 3, h4-size 6, h56-rule 4, h-weight 5, h-color 5, code-pad 4, code-radius 2, hidden 1.
WebKit: strong to hidden, and gap, h3-section, list-indent, wrap, quote-muted, were measured red with the same counts. The rest of the early sweep ran while WebKit was unavailable (one line of FAIL for it): owed.
Two found by the sweep and fixed: the long-address test passed in Firefox without `overflow-wrap` (Firefox breaks after a slash; the word now has none), and nothing read the quote's colour.

## Picks for the user (none confirmed)

- h3 is the sub-heading role, h4 the title, h5 and h6 the body size in weight 600, h6 muted; all headings are `--color-strong`, weight 600, one line of their size plus the leading.
- A list's text starts one slot in (`--slot`), a marker hangs in that room. The brief said "an inset token"; the text edge (2M) is 2px at 10px and cannot hold a marker, and `kit/CLAUDE.md` says an affix is an H-square cell, not a slot, so the reason is "the room an icon takes in a row", not a measured match with a row's text. A number of two digits at 10px hangs a few pixels past the prose's start.
- A quote: its text at the text edge, a rule of one border, muted.
- Inline code: label size, mono, `--color-under-1`, padding `--inset`, radius `--nested-radius`, `line-height: 0` so it costs no line height (without it a line grew by 1px in Chromium, 0.5px in Firefox). In the dark scheme `--color-under-1` equals the middle ground, so the quiet ground is not visible (shots, `prose-14px-dark-380-*`); a stronger step is the user's.
- A word in a table cell does not wrap (the scroll part resets `overflow-wrap`), so a wide table scrolls.
- The words option is `a native <div class="prose">`, because the check refuses a bare selector as a `use`.

## Found

- `docs/loops/route-trial/tasks.json` has `words-1` and `words-2`; the check asks one consumer task per choice, so none is needed, but the new option has no task of its own (`words-3`). Out of scope.
- WebKit alone fails the site's "no specimen wider than the whole line" at `/patterns/code` ("A long line, 14px", 20px more than it shows): the code pattern's example, not this layer's files; WebKit had been owed since L-350.
- The headless line: h3 and h4 fallbacks are divided by the heading's size over 16 (a line-height's em is the element's own), so the fixture's headless layout equals the tokens' at 16px.
- Shots: `shots/prose-<F>px-<scheme>-<width>-<engine>.png`, in an agent turn, at 10px and 14px at 380 and 14px and 22px at 900, light and dark. Read (Chromium 14px light, WebKit 14px dark, Firefox 10px light): rhythm, nested bullets, 12-item numbered list, quote rule, code block and a table scrolling in its part look as intended; the other shots were not opened. The scroll part's focus ring is not in a shot (asserted by the test).
