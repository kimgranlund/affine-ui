# L-192: D113, five text strengths on fixed steps, the selected row at accent 3

Status: record.

## What changed

- `tokens/color`: `--color-strong` (neutral 12) and `--color-disabled` (neutral 7) are new; `--color-ink` is neutral 11 (was 12), `--color-muted` 10 (was 11), `--color-faint` 8 (was 9); `--color-quiet` is gone; `--color-tint` is accent 3 in both schemes (was 5). The manifest has defaults, notes, guidance (`what`, `use`, `avoid`, `on`, `pairs`), the `contrast` list (strong on the five rungs, tint, hover, press; faint and disabled on the rungs, faint now `text` not `large`) and the five-roles rules sentence. Fallbacks: strong `black`, ink `black` (as before), muted `dimgray`, faint `darkgray`, disabled `lightgray` (nearest by tone on the Neutral list, step 7 being edge's `lightgray` too); all stay on the lists.
- `check`: `--color-quiet` is in the retired-names line (with a fixture); three fixtures read the new steps (a type-role weight fixture, the sRGB companion fixture, the jig's text step 11).
- `docs/vocabulary.json`: "quiet" a hidden label of colour role, the role list's definition names the five; `docs/model.md`: a "Text strengths" section.

## Readers, by job

| Reader | Was | Now | Why |
|---|---|---|---|
| every `--color-quiet` (table, index, sheet label and kicker, specimens and story captions, command group, empty and footer, the kicker, site's bar) | quiet 10 | muted 10 | same step, role retired |
| `--<id>-placeholder-fg` (input, number, textarea, combobox, date picker, OTP, select, upload) | muted | faint | a placeholder sits back |
| combobox, select and menu-item chevrons; the calendar's other months (`--calendar-outside-fg`) | faint | faint | what sits back; `--calendar-muted-fg` (weekday names, month controls) returned to muted in L-196 |
| `--<id>-disabled-fg` (option, menu-item, tree-item, pagination, whose gap marker shares the property) | muted | disabled | text that cannot be used |
| `--pattern-sheet-prose-fg`, `--pattern-story-prose-fg`, `--pattern-index-text-fg`, `--field-label-inline-fg` | muted | ink | prose that is read and a label are default text |
| headings: new `--card-heading-fg`, `--pattern-{dialog,drawer,empty,alert}-heading-fg`, `--text-heading-color`, the `.t-display`, `.t-heading`, `.t-subheading`, `.t-title` classes, the jig's group titles and drawn strong text | ink (inherited) | strong | headings read strong; a toned alert heading keeps its status colour |
| everything else that read ink, muted or faint (descriptions, help, captions, kbd, tabs, tree carets, table idle caret) | | unchanged name | the job did not change; the step did |

A fix found on the way: the sheet's prose rule outranked the summary rule by specificity (both were muted, so nothing showed); the prose rule now leaves `[data-part="summary"]` alone.

## Proof

Red before, in the old tree: the tests that read a role by name failed once the steps moved (placeholders in input, number, select; the disabled option; the inline label; pagination; the sheet summary and prose, in three sizes; tokens' roles and sRGB companion; ui-text headings; the jig's text; the site's text-role walk, 54 wrong). Each is moved to the new role: input, number and select placeholders faint, a disabled option and pagination disabled, the inline label ink, tokens read strong, ink 11, muted 10, faint 8, disabled 7 and tint 3, ui-text's heading variants strong, a neutral alert's heading strong (new assertion), a body paragraph ink and a summary muted (new assertion), the site's prose ink. The first full check printed 45 FAIL lines (15 an engine); this tree is gated with the tests named.

Screenshots in `shots/` (Chromium, light and dark, 14px: the select, input and card sheets, the demo): headings and the page title are the strongest text, a placeholder and a chevron are visibly lighter than a value, help text and icons sit between.

## Picks, not confirmed

- Fallbacks above; disabled `lightgray`.
- Inline field label to ink (the brief lists labels under ink), the sheet summary is muted (a description); L-196 made it so, since the heading classes' colour had beaten the sheet's rule.
- The pagination gap marker takes the disabled role (it shares `--pattern-pagination-disabled-fg`).
- Tree and disclosure carets stay muted; only chevrons of the select, combobox and menu item went faint.
- A field group's kicker title stays muted.
- `ui-text` gets one `--text-heading-color` for its four heading variants.

## Not verified

- Firefox and WebKit screenshots (the check ran the tests in three engines).
- The contrast targets and the measuring check are L-193: nothing is measured here; strong, ink, muted, faint and disabled may miss targets on some grounds.
- The open select list with a selected row at accent 3 was not photographed (the click did not open it in the screenshot script); the tint value is held by the tokens test.
- `docs/STATE.md`, `docs/decisions.md` and the registries are not touched.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **Text strengths (L-192, L-193, D113, 2026-12-06).** Five text roles on fixed neutral steps: strong 12, ink 11, muted 10, faint 8, disabled 7; `--color-quiet` retired (a check line refuses it); the tint is accent 3. Headings read strong, placeholders faint, disabled text disabled; new `--<id>-heading-fg` on card, dialog, drawer, empty, alert and `ui-text`. L-193: the colour manifest names each strength's target (strong 75, ink 60, muted 45, faint 30, disabled under faint) and a check measures APCA Lc for every strength on every ground it pairs with, in both schemes, from the source's sRGB values (not a drawn page). Four light misses are accepted in the manifest, each red once it stops missing: strong on under-2 and on hover 74.5, strong on press 66.8 (no darker step), ink on press 57.8. Picks, not confirmed: strong 75, `lightgray` as the disabled fallback, the inline label at ink. Left: `tokens/manifest.ts` does not type the three new keys and its "judges no contrast" comment is now false; `scripts/CLAUDE.md` and `tokens/CLAUDE.md` do not describe the line (sentences in L-193's `result.md`).

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-192 to L-195 (2026-12-07, at 66e9cbe6)** failed all four, each on narrow faults: L-192, a site page's summary sentence draws strong (the heading classes' colour is unlayered in `tokens.geometry.css` and beats the sheet's `@layer kit` rule), and the calendar's weekday names and month controls went to faint (`--calendar-muted-fg`), faint on their press ground at Lc 24.7; L-193, the fixture holding disabled below faint compares 0 with 0 (the rule replaced by `true` stays green); L-194, the nesting story's captions are false under a tier (its `ui-tier` adds its own step); L-195, a flush menu's rows inside a `role="group"` get no flush padding, and under forced colours a flush listbox's active option has no mark. APCA figures confirmed against the reference (70 cells, within 0.4 at 8 bits). Notes: 17 of 24 colour mutations unheld by the kit suite; ten flush rules unheld; a flush menu beside a plain submenu leaves a 4px gap; at 380px under Brand some specimens are wider than their box; `flush` also names a relief and `ui-menu:state(flush)`; false sentences in L-192's, L-194's and L-195's `result.md` and `scripts/CLAUDE.md`. A checked subset ran in three engines, 1,509 passes.
