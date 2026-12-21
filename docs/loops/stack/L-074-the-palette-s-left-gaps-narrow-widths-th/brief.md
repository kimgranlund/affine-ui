# L-074: The palette's left gaps: narrow widths, the trailing part in select and listbox, the ellipsis, the demo's close

Status: record.

Why: L-069 recorded four gaps, and the user said "complete all the mentioned tasks" (2026-11-27) over a list that named them.

1. **At 380px with 22px text, the palette clips.** Labels, a filter chip and the footer hints are cut. Make the palette usable there:
   - the chips scroll sideways in their row, or wrap (pick one, say why);
   - the footer's hints wrap or drop to the essential ones;
   - a row's label ellipsizes before its end part, and the end part never covers it.

   Screenshots at 380 and 768px, 14 and 22px, light, in Chromium, with one each in Firefox and WebKit. Read them.
2. **`ui-select` and `ui-listbox` still read an option's end part.** Their typeahead, the select box's shown text and the name take the option's `label` (L-069's `optionLabel()`), never the end part. Tests in each.
3. **A row with an end part loses the label's ellipsis.** Give the label its own ellipsis, with the end part fixed at the row's end. Test that a long label ends in an ellipsis and keeps the end part whole.
4. **The demo's palette has no close button,** because `demo/icons.js` registers no `x`. Register Phosphor's `x` there (bold, regular and light, as the demo's other icons; copy the path from the package in `node_modules` if present, else from the kit's glyphs, and say which), and add the close part to the demo's palette.

Scope:
- `kit/blocks/command`
- `kit/components/option`, `kit/components/select`, `kit/components/listbox`
- `kit/test/block-command.test.js`, `option.test.js`, `select.test.js`, `listbox.test.js`
- `demo/index.html`, `demo/icons.js`

A file outside this scope is a plan defect: stop and report it. Another builder works on `tokens/materials` and `tokens/elevation` beside you: do not touch those.

## How to finish

Run:
- `npm run build`
- `npm run check:static`
- `node scripts/check.mjs --only block-command,option,select,listbox,pages`

If WebKit fails at once saying the screen is locked, say so.

## Rules

- Follow the root `CLAUDE.md`, `kit/CLAUDE.md` and `kit/blocks/CLAUDE.md`.
- Never edit a generated file.
- Never open, read or grep `.env` or `.env.example`.
- Do not commit.
- Any server you start uses neither port 3000 nor 8080.
- Wait for a long check by its notification, never an `until … pgrep -f` loop.

Write `result.md` beside this brief: what changed, picks not confirmed, what you saw, what is now false in `docs/STATE.md`.
