# L-043: Structures: tree grid rows, tabs change, nav menu arrows and repositioning, calendar's other-month days, indeterminate bar, spinner under reduced motion, shell landmarks, trigger panel

Status: record.

Asked, in these words (picks review, `docs/loops/picks-review/result.md`, rows by id): `treegrid-cells` "Rows focusable, with Enter toggling. individual cells can also focus"; `treegrid-close-focus` "Focus moves to the parent row"; `tabs-selection-moves` "Fire a change when the selection moves"; `nav-menu-no-arrows` "Arrow keys between items"; `nav-menu-resize` "Reposition on resize. Keep this as CSS native as possible"; `calendar-other-month` "Show them dimmed"; `progress-indeterminate` "An animated indeterminate bar"; `spinner-reduced-motion` "A slower turn"; `shell-no-roles` "bring this up to standards"; `trigger-modal` "Keep the panel open beneath"; `trigger-rtl` "Mirror for right to left".

Scope: `kit/components/{treegrid,tabs,tab,tab-panel,calendar,date-picker,progress,spinner}`, `kit/blocks/{nav-menu,trigger}`, `kit/shells/app`, `kit/core/roving.js`, `kit/core/disclosure.js`, `kit/test`, `tokens/motion`, `demo`, `site`, `scripts/check.mjs`, `scripts/site-check.mjs`. A file outside it: stop and report a plan defect.

## What to build

1. **Tree grid (APG treegrid, rows first):** a row takes focus as well as a cell; Left and Right on a focused row close and open a parent (or go to the parent row), Right from an open row moves into its first cell, Left from a first cell back to its row; Enter on a parent row toggles it. When a parent closes with focus inside it, focus goes to the parent row. Keep the cell keys that exist. Keymap rows in the manifest, run by the conformance gate.
2. **Tabs:** when the selected tab is removed, hidden or disabled and the selection moves, fire `change` (and `input` if the kit's change path does for a user pick; follow `kit/core` and say which), with the new value; a value with no matching tab still waits, silent.
3. **Nav menu:** arrow keys move between the top-level items (roving, Home and End), and Down opens / enters a panel per APG disclosure navigation; an open panel repositions on resize, by CSS anchoring where it can (no resize listener if CSS does it), and an ancestor's overflow no longer clips it if a top-layer or anchor route fixes that; say what you used.
4. **Calendar:** days of the previous and next month fill the grid, dimmed (a text role: `quiet` or `faint`, say which), not selectable or selectable as the APG date-picker example does; pick, say so, and keep keys and names right. The date picker's popup calendar follows.
5. **Progress:** with no value, an animated indeterminate bar (a duration property with its reason; still under reduced motion, or slower, matching the spinner); the percentage is read as now.
6. **Spinner:** under reduced motion, a slower turn instead of none (a named property, its reason in the manifest).
7. **App shell:** the landmarks APG and HTML expect: the header a `banner` where it is the page's, the sidebar a `navigation` (named) or `complementary` as fits, the content `main`; use native elements or roles, without doubling a page's own landmarks. Say what you chose.
8. **Trigger panel:** a modal dialog opened from the panel leaves the panel open beneath it, and focus returns into the panel when the dialog closes; the panel's sides mirror under `dir="rtl"`.
9. Manifests, classes and stylesheets change together; the demo and the site show each where they show the component.

## Proof

- Each behaviour has a test that fails without it, in three engines; say which mutations you ran.
- `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count and any `skip` or `stale`.
- Screenshots in `shots/` beside this brief (ignored by git): the tree grid with a focused row, the calendar with dimmed days, the indeterminate bar, the nav menu with an open panel, the shell, at 14px in Chromium, Firefox and WebKit, and one at 10 and 22px of the calendar. Read them; say which you read.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
