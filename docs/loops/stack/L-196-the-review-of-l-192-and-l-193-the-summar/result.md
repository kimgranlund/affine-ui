# L-196: result

Status: record.

Built (the review of L-192 and L-193; D113).

- **Summary strength.** `tokens/type/type-roles.css`: the heading and subtitle/kicker colours moved into `@layer kit`, with `@layer base, kit;` named first (the token file loads before `reset.css`). A kit rule of more specificity now wins over a heading class: the sheet's summary (`p.ty.t-title[data-part="summary"]`) draws muted. An unlayered page rule still beats the type roles. No box moves (only `color` moved). Test in `kit/test/pattern-sheet.test.js` reads the summary with its `ty t-title` classes. A check fixture's `.t-title` text followed the stylesheet.
- **Calendar.** `--calendar-muted-fg` back to `--color-muted` (weekday names, month controls); other months stay faint (`--calendar-outside-fg`); new `--calendar-title-fg` (strong) for the month title. Manifest sentences and colours list updated. Test in `kit/test/calendar.test.js`.
- **D113 headings.** Made strong: the calendar's month title and the App Shell sidebar's head (`--shell-app-sidebar-head-fg`; test in `kit/test/shell-app.test.js`). Looked at and left: card, dialog, drawer, empty and alert headings already read their own strong `-heading-fg`; the jig's `h3` and `strong` are the jig's canvas; the hover card's `strong` is example markup.
- **L-193 fixture.** The disabled line compared 0 with 0. Replaced by a fixture that moves `--color-disabled` to neutral 9, above faint (neutral 8): red ("not below --color-faint's"). Proven: with `ok = true` in `strengthMeasure` the check printed FAIL for it; restored.
- **Sentences.** `scripts/CLAUDE.md` line 30 takes L-193's wording (shortened to the word budget); the check line says "in each of 70 cells (35 pairs, two schemes)"; L-192's readers-table row and summary pick, and L-193's sentence header, corrected.

Picks, not confirmed: the layer name `kit` for the type colours; the new properties `--calendar-title-fg` and `--shell-app-sidebar-head-fg`.
