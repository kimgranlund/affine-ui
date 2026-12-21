# L-196: The review of L-192 and L-193: the summary's strength, the calendar's muted text, the disabled fixture

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `tokens`, `kit/components/calendar`, `kit/patterns/sheet`, `kit/shells`, `kit/test/sheet.test.js`, `kit/test/calendar.test.js`, `kit/test/text-roles.test.js`, `kit/test/suite.js`, `kit/test/pattern-sheet.test.js`, `kit/test/shell-app.test.js`, `scripts/check.mjs`, `scripts/lib.mjs`, `scripts/CLAUDE.md`, `docs/loops/stack`.

## What to build (the review of L-192 to L-193, recorded in docs/STATE.md; D113)

1. The summary under a site page's heading (`p.ty.t-title[data-part="summary"]`) draws neutral 12: the heading classes' `color` in `tokens/type/type-roles.css` is unlayered in `tokens/tokens.geometry.css` and beats the sheet's `@layer kit` rule (`kit/patterns/sheet/sheet.css:38`). Make the summary muted (neutral 10), as D113 and the sheet manifest say, without moving a box; prefer putting the type-role colours where a kit rule can win (a layer, or `:where()`), and check every other element carrying a heading class in site and demo keeps the colour it should. A test that reads the summary *with* its `ty t-title` classes, red before.
2. The calendar: `--calendar-muted-fg` colours the weekday names and the month controls; return it to muted (neutral 10); the other months' days stay faint (`--calendar-outside-fg`). Fix `calendar.manifest.ts`'s sentences (line ~70). A test reading the weekday names' colour, red before.
3. D113: headings and strong text read strong. The calendar's month title and the App Shell sidebar's head inherit ink; make them strong. Look for other bare headings or `strong` in kit components that inherit ink and list what you change.
4. L-193: the fixture "disabled is held below another strength" (scripts/check.mjs ~526) compares 0 with 0. Add a fixture where disabled at neutral 9 is red (the function reports it when called directly); prove the line red with `ok = true` in `strengthMeasure`.
5. Sentences: `scripts/CLAUDE.md:30` ("nothing judges contrast") with L-193's `result.md` wording; the check line's "on each of its 70 grounds" to "in each of 70 cells (35 pairs, two schemes)"; L-192's `result.md` readers-table row and its "sheet summary kept muted" pick.
Gate: `node scripts/stack.mjs done L-196 --only tokens,text,pattern-sheet,calendar`. Two other builders work at once on `site`/`scripts/site-check.mjs` (L-197) and menu/listbox/select/combobox/`kit/test/flush.test.js` (L-198): do not touch those. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
