# left-harness: the lane's result

The leftovers of 2026-12-21 (the user's "Run leftovers"): four faults of the conformance, reach and headless harness, from `docs/loops/gap-conformance/result.md` and `docs/loops/gap-serve/result.md`.
Files changed: `kit/test/conformance.js`, `kit/test/conformance.test.js`, `kit/test/cases.js`, `scripts/check/browser.mjs`. No component, registry or `docs/STATE.md` changed.
The run stopped early, at the coordinator's word: the Mac ran out of memory (64 GB full, 27 GB swapped), and Kim chose to wait. No browser run is to start before the morning of 22 December.

## Per item

| Item | State | Evidence |
|---|---|---|
| 1. The top modal with focus in none | **Proven** | Red, then green, in three engines |
| 2. Reach reads a closed popup | **Fix proven; whole-kit run red** | The fixture is red, then green, in three engines. The whole-kit run then fails on names that reached only through a closed popup (below) |
| 3. The headless line measures popups closed | **Proven to bite; one false FAIL fixed but not yet proven** | A planted fallback fault fails only on the `· open` cases, in three engines. `ui-option`'s open cases failed in the whole-kit run, and the fix is not yet run |
| 4. A throw in the kit part's `goto` | **Proven** | One FAIL per engine for each plant, none timed out. Both plants removed |

1. `conformance.js` now keeps its own record of the order in which modal dialogs were shown, because `kit/core/modal.js` keeps none and is not this lane's file. The record is one `MutationObserver` per document on `open` (`attributeOldValue`): an attribute added counts as a show. It is started at import and taken with `takeRecords()` at every read, so a `roles()` call right after `showModal()` sees it. `topShown` keeps `topModal`'s holder of focus. With focus in no open modal, it takes the open modal that was shown last, and falls back to `topModal` only for dialogs shown before the record began.
   - Fixture: "with focus in no open modal, the top modal is the one shown last, not the last in document order". It shows `second`, then `first`, blurs, and asserts that focus is in neither dialog. Then the reverse, then the top one closed.
   - Red: it failed in Chromium, Firefox and WebKit with `expected [in-first], got [in-second]`. Green: `--only conformance`, 822 passes and 0 FAIL.
   - `topModal` itself still falls back to document order. Its other callers (`behindModal`, the kit's own Escape routing) are unchanged.
2. `snapshot(host, { drawn: true })` in `cases.js` leaves out every element in a closed popup: a `[popover]` that is not `:popover-open`, or a `dialog` that is not `[open]`. The reach page (`browser.mjs`) passes it in its three calls. The default, used by `docs/loops/token-blocks/paint.mjs`, still reads every element.
   - The brief named `scripts/check/paint.mjs`, but no such file exists: the sharer is `docs/loops/token-blocks/paint.mjs`, which this lane did not touch.
   - Fixture: "a reach snapshot leaves out a closed popover or dialog, and reads it once it shows". Red in three engines (`[true,true]`), green after.
   - `cases.js` also gives each non-frozen component that has an `open` state an `example · <title> · open` case for each example that names no state. Disabled and time-only examples are left out, and so are blocks, whose open driver starts on a part an example may lack. Without this, the menu's labels and marks are drawn in no case.
3. In the headless layout line ("without the tokens lays out as with them at 16px"), each frame first measures the variants, as before. It then measures each `open` case of `cases.js` (`apply()`, with the suite page's trusted `drive`), with its popup drawn. A case that does not open is a problem of its line.
   - Proof: a planted fallback, `--popover-offset`'s `0.4375em` changed to `0.5em`. The line failed in three engines, and only on `default · open`, `side=below · open` and the other `· open` cases. The closed variants do not compare margins, so before this change the line could not see the fault. The plant was restored (`git status` is clean there).
   - The trial run (`--only select,popover,tooltip,hover-card,menu,combobox,date-picker`) passed the line for all seven in three engines.
4. `gotoOrFail` (`browser.mjs`), used by the kit part's `suiteOn`: `goto` keeps no timeout of its own. But a console error while the page is still `about:blank` rejects at once, with the error's text. That is how WebKit refuses a restricted port: a console message and no request, so its `goto` never settled.
   - Plant 1, the `goto` to `http://127.0.0.1:1/` (as gap-serve planted it): one `kit suite failed` per engine. WebKit's line reads "Not allowed to use restricted network port 1 … (the navigation … was refused before the page loaded)", and no engine timed out.
   - Plant 2, a literal `throw` after the `goto`: `kit suite failed: LANE-PLANT goto`, once per engine. Both plants were removed: the file was copied back, and a grep finds neither.

## The whole kit, before and after

Each run was `CHECK_SERIAL=1 node scripts/check.mjs --only <every component, block, shell, private component, pattern>,conformance` (97 names).

- **Before** (HEAD): 7,199 passes and 1 FAIL. The FAIL is Firefox, `ui-listbox without the tokens lays out as with them at 16px` (the `flush` variant), and it is already there on HEAD.
- **After** (items 1 to 4, before the last two harness fixes below): 7,194 passes, with 2,143 in each engine. That Firefox FAIL did not recur. Four lines fail in each engine:

| Line | Cause | Kind |
|---|---|---|
| `ui-option` without the tokens lays out … | The frame defined only the example's tags, so the `ui-select` around an option's open case was undefined | Harness. Fixed (case tags are defined in the frame), **not yet run** |
| each case reaches its state and holds still | `ui-date-picker` "A time alone · open" and `block-composer`'s disabled and "least it takes" examples cannot open | Harness. Fixed (no open case for those examples or for blocks), **not yet run** |
| the same line, Chromium only | `block-command` `default · open` and `default · caret-focus` did not hold still | **Unknown**. These are existing cases. The drawn-only snapshot may count a list inside the palette that opens late, or it may be a flake. Not rerun |
| every listed property restyles / reaches from an ancestor | Names that only a closed popup's computed style ever "reached" | Below |

The reach names that now fail: they passed before only through a closed popup.

- **Finding (the kit, not the gate): `--select-list-offset` and `--combobox-list-offset`.** `side.js` reads the offset once, when the list opens (`getComputedStyle(list).marginTop`), and then writes an inline `margin: 0`. A change to the name while the list is open moves nothing. The gate is right that the drawn list does not follow the name. Whether the place should follow it (place again on a style change) or reach should set such names before the open is a question for the orchestrator. Not changed.
- **A harness gap: `ui-menu-item`** (`--menu-item-disabled-fg`, `--menu-item-chevron-glyph-size`, `--menu-item-chevron-fg`). Its examples sit in a closed `ui-menu`, and it has no open case. It needs the treatment `ui-option` has (its case driven inside an opened menu). Not built.
- **A harness gap: `block-trigger`'s panel** (`--block-trigger-panel-max-width`, `-gap`, `-padding`, `-border-width`, `-border-color`, `-radius`, `-bg`, `-fg`, `-shadow`, `-filter`, `-rim`). Its `open` state has no `drive` in its manifest, so no reach case opens the panel. That needs a drive in `kit/blocks/trigger/trigger.manifest.ts` (not this lane's file) or an entry in `STATES`.
- **A harness gap: `block-composer`** (`--block-composer-panel-gap`). It failed even while two of its examples opened (the tools menu). The gap is read by a panel that no open case shows (the effort panel, by its manifest). It needs a case for that panel.

So the tighter gate is now **red on popup names** until those cases exist, and the one finding above is answered. The lane is not ready to gate.

## Checks

- `npm run build`: exit 0.
- `npm run check:static`, after every edit: exit 0, with 760 passes and no FAIL or skip line. Its six `stale` lines are published pages behind the build.
- Browser runs, one at a time: `--only conformance` (red, then green, for items 1 and 2), the seven-popup trial, the planted popover run, the two `--only tier` plants and the two whole-kit runs. No full check was run, and no `touched.mjs`.

## Not yet proven (for the morning of 22 December)

1. `--only option,date-picker,composer,command` in three engines. It should show the two harness fixes green, and whether `block-command`'s "did not hold still" comes back.
2. Then build the `ui-menu-item`, `block-trigger` and `block-composer` open cases, and run the whole kit again in Chromium. Until then the reach lines for those names stay red: that is the gate working, not a false positive.

## Finished on 2026-12-23

- **The missing open cases** (`cases.js`): two for `ui-menu-item` in its open menu (a disabled item; one with a submenu), whose `holder` is the menu that is driven and claimed, so the item stays the root; and `LAYER_EXTRA`, by tag, for `block-trigger`'s panel and `block-composer`'s effort panel. No manifest changed.
- **`block-command` "did not hold still" in Chromium was real, and not the palette's.** `getComputedStyle` gives the `auto` margins of a shown dialog as `0px` until the next layout, then their used lengths (266px and 93px); its box does not move. A probe in the reach page named `--block-command-width` as the name that caused that layout. A drawn snapshot now leaves out the margins of a dialog out of the flow; a margin that does something moves the box, which is read.
- **The two offset names** reach since left-offset (PR 110) made an open list follow them.
- Ran in Chromium and Firefox, 0 FAIL: `--only block-command,block-dialog,pattern-dialog,pattern-drawer,select,combobox,menu-item,option,date-picker,block-trigger,block-composer,conformance`. WebKit was owed there (a locked screen); the gate below runs it.
