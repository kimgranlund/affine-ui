# L-191 result: the batch after D112, menubar bar items and the palette's rows

Status: record.

## What changed
- `ui-menubar`: a bar item has no list around it, so L-190's M-wide empty end put its text M from its edge. The menubar sets it: `--_menubar-item-end-width` (public `--menubar-item-end-width`, default `--text-edge`, 2M) and the rule `ui-menubar > ui-menu-item { padding-inline }`; menu items in menus are untouched. Manifest: the property and the `--text-edge` token. Test expectation and name: 2M (D112).
- `block-command`: the rows start one margin in (the option's own end, M), so their text sits 2M in; the field's empty start and end were H / 2 and put the field's text past the row's (10px: 429 against 423 in the batch's test). They are now one margin (`--block-command-empty-end-width`), a group heading's inline padding is M, the empty line's 2M, so heading, row, field and empty line share one text line. Tests: the row's empty start M, the heading's both sides M, names changed.

## Red before, green after
Before: `node scripts/check.mjs --only menubar,block-command` exit 1, 12 FAIL lines (menubar at 10, 14, 22px and block-command, each in Chromium, Firefox, WebKit). After, with `--only menubar,menu-item,menu,block-command`: no FAIL and no skip in the layer's lines in three engines; the one FAIL left is `docs/STATE.md refers to Q36` (the orchestrator's file, out of scope).

## Pick, for the user
- A bar item's text sits 2M in (like a field; between a row and a button).
- The palette's field, headings and empty line moved to 2M too, not only its rows, to keep "the field's text starts where a command's does".

## Not verified
- No screenshots; `stack.mjs batch` not run.
