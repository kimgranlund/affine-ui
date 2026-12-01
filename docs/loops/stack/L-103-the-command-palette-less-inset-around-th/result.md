# L-103 result: the command palette, less inset

Status: record.

## Built

The user: "too much padding/inset now". Every side inset and vertical space of the palette that was a slot (S) is now a margin (M); this supersedes "everything one slot in" of 2026-11-27 (the header comment of `command.css` and the manifest's prose say so).

| Property (`--block-command-…`) | Before | Now |
|---|---|---|
| `field-height` | H + 2S | H + 2M |
| `field-padding-inline` | S | M |
| `field-close-room` | H + S | H + M |
| `close-inset` | S | M (still centres the close part in the field's row) |
| `filters-height` | H + S | H + M |
| `filters-padding` | S | M (above and at each side) |
| `list-padding` | S | M |
| `group-gap` | S | M |
| `empty-padding-inline` | S + H / 2 | M + H / 2 |
| `footer-padding-inline` | S | M |
| `height` | 11H + 3S + 12M + 3B | **11H + 15M + 3B** |

The set height: borders 2B, field H + 2M, filters H + M, the list 8(H + M) + 2M, footer H + 2M + B; H: 1 + 1 + 8 + 1 = 11, M: 2 + 1 + 8 + 2 + 2 = 15, B: 3. An exact line in F at every size (526px at 16px text, was 577). Unchanged: `--block-command-inset` (the dialog's distance from the viewport's sides, one slot: it is not an inset of a part), the row H + M, the cells H, an empty end H / 2, the group heading's H / 2.

The search glyph, the first chip's edge, a group, a row and its icon cell, and the footer's first hint all start M in from the dialog's border; a heading's text and a row's text start H / 2 (or H after an icon) further, where the field's text does.

Files: `kit/blocks/command/command.css`, `command.manifest.ts` (defaults, notes, prose, 526px), `kit/test/block-command.test.js` (the S assertions now read M; set-height formulas; new test "the field's glyph, the first chip, a group's heading, a row and the footer's first hint all start one margin in, on one vertical line, at 10, 14 and 22px", which also holds the chips M under the rule and the filters' row H + M; it fails on the old S inset).

Seen (headless Chromium, the site's `#/blocks/command`, the 14px specimen, scratchpad `l103/before14.png` and `l103/after14.png`): before, a roomy palette, the glyph and chips indented well in from the rule and the sides, a wide gap under the field and a tall field row; after, the field row is shorter, the chips sit close under the rule, the group headings, rows and key hints stand on one left line with the glyph and the first chip's edge, the close button is centred in the field row at one margin from the end, the dialog is 45px shorter (3S - 3M at the page's size). Nothing clipped, nothing overlapped.

## Picks, not confirmed

- M for every inset, vertical spaces included (the brief's), so the field is H + 2M and the filters H + M; the heading's gap to its group above is M, now equal to the heading's own padding under it.
- `--block-command-inset` (viewport distance) kept at S.
- Property meanings: the same properties, with smaller defaults; names unchanged, so a page that set one keeps its value.

## Left

- Not changed: the dialog pattern's own padding (none), the empty part's top padding (already M).
- L-100's combobox end cell: see the report; the palette's cells are set by this sheet (`--block-command-cell-width`).
- Screenshots in Firefox and WebKit not taken; the full check not run (the brief).
