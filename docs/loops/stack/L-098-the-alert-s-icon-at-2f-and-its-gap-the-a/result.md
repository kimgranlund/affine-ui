# L-098: the alert's icon at 2F and its gap the alert's padding

Status: done.

The user, in a comment on the published demo's "Draft kept" alert: "1.5 - 2x icon size and gap should match container margin".

## Built

- The alert's icon is 2F square, twice the small icon (`--pattern-alert-icon-size`, `calc(2 * var(--icon-sm))`), its glyph filling the box. Against the md icon that is 1.8 times at 10px text, 1.65 at 14px and 1.5 at 22px, inside the asked range at every size. Before, it was a slot box with an md glyph.
- The gap between the icon and the body is the alert's own padding inside its border (`--pattern-alert-gap`, `--surface-padding` − B), the same space as from the border to the icon. Before, it was the gutter (M).
- The manifest's tokens (`--icon-sm` in for `--gutter`), properties and notes change with the stylesheet.

## Proof

- `pattern-alert.test.js`: the geometry test at 10, 14 and 22px reads the icon box (2F, both sides), the glyph filling it and the gap equal to the padding inside the border; it passes in Chromium, Firefox and WebKit (`node scripts/check.mjs --only pattern-alert`, 0 FAIL).
- Not run: the test on the old CSS (its old assertions held the slot box and the gutter, which the new values differ from at every size).

## Picks, not confirmed

- 2F rather than 1.5 or 2 times the md icon: 2F is a line in F and stays inside the range at every size.
- "Container margin" read as the alert's padding, not the token M.
- The icon stays at the top of the body; it is not centred on the heading's line.

## Left

- The toast and the empty pattern size their icons their own way (the empty's is 2H).
