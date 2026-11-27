# L-071: Table headings: Phosphor carets for sorting, and a grabber for movable columns

Status: record.

Why: the user, 2026-11-27, pointing at the table pattern's specimen on the site: "use proper phosphor icons carets (and grabbers) for column sortable / grabbable headers".

The table pattern (`kit/patterns/table/table.css`) draws the sort mark as a text glyph in a `::after`: `\25B2` for ascending and `\25BC` for descending, in the accent colour. That glyph is a filled triangle, not Phosphor. It reads Lc 19 in light (a known gap). It is in the heading's accessible name (a known gap). An `aria-sort="none"` heading (sortable, not sorted) shows nothing.

## What to build

1. **Sort carets are Phosphor glyphs**, drawn from Phosphor's own path data (the bold weight, as the kit's own glyphs in `kit/components/icon/marks.js`), not a text character:
   - ascending: caret-up;
   - descending: caret-down;
   - sortable but not sorted (`aria-sort="none"`): caret-up-down, in a quieter colour.

   The table is a pattern with no script, so `ui-icon` is not available here. Draw each glyph as a CSS `mask-image` (an SVG data URI of the Phosphor path) on a pseudo-element, sized by a token. Paint it `currentColor`, or a role.

   Decisions to make and report:
   - The size: an icon size token, sized to the heading's line.
   - The colour: the heading's own colour when sorted, the faint or quiet role when unsorted. Retire the accent caret unless that breaks something.
   - The gap from the text.
   - Whether the caret sits right after the text, or at the cell's end in a figure column.

   A mask draws nothing into the accessible name, which fixes that gap. Say so.
2. **A grabber for a movable column**: a heading marked (pick the name, for example `data-grab`, and say why) shows Phosphor's dots-six-vertical at the heading's start, in the quiet role, as a mask the same way.
   - It is a look only: the pattern does not move columns.
   - The manifest says the page supplies the drag, and with it a keyboard way to move a column (WCAG 2.5.7).
   - If a grab cursor is part of the look, add it.
3. **The manifest, the CSS and the validator change together.** That covers the new attribute, the properties (a size, a colour per state, a gap), and an example with a sortable, a sorted and a grabbable column.
   - The site's table sheet and the matrix pick these up from the manifest.
   - Update the specimens' example so all three marks show.
4. **A test that reads painted pixels**, as `kit/CLAUDE.md`'s "Stubs and paint" rule asks for a mask: pixels inside and outside the caret's shape in three engines, and under forced colours, where a mask keeps `currentColor` as CanvasText. Say what you saw.
5. **Screenshots** before and after, at 10, 14 and 22px, in light and dark, in Chromium, with one each in Firefox and WebKit. Read them.

Scope: `kit/patterns/table`, `kit/components/icon/marks.js` (only to share path data, changing no component's look), `kit/test/pattern-table.test.js`. The site and the demo take the manifest's example by build; if one needs a hand edit, report it. A file outside: stop and report a plan defect.
- `kit/patterns/table`
- `kit/components/icon` (only to share the path data if that is cleaner, without changing any component's look)
- `kit/test`
- `site/` (only if a specimen or copy needs it)
- `demo/index.html` (if its table shows a sort)

A file outside this scope is a plan defect: stop and report it.

## How to finish

Do not run the full `npm run check`. Run:
- `npm run build`
- `npm run check:static`
- `node scripts/check.mjs --only pattern-table,site,pages`

If WebKit fails at once saying the macOS session is locked, report it.

## Rules

- Follow the root `CLAUDE.md`, `kit/CLAUDE.md` and `kit/patterns/CLAUDE.md`.
- Never edit a generated file.
- Never open, read or grep `.env` or `.env.example`.
- Do not commit.
- Any server you start uses neither port 3000 nor 8080.
- Wait for a long check by its notification, never an `until … pgrep -f` loop.

Write `result.md` beside this brief, with:
- what changed;
- every pick not confirmed;
- what you saw on screen;
- what is now false in `docs/STATE.md` (the caret gaps under "Known gaps");
- what was not done.
