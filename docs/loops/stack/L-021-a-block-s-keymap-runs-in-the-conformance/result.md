# L-021: result

Status: record.

Step 4c of `docs/loops/schema-stages/plan.md`: a layer's keymap runs. Files changed: `scripts/check.mjs` (the browser conformance part), `kit/blocks/index/index.manifest.ts`, `kit/blocks/command/command.manifest.ts`, `kit/blocks/nav-menu/nav-menu.manifest.ts`, `kit/blocks/trigger/trigger.manifest.ts`, `kit/blocks/trigger/components/handle/handle.manifest.ts`, and the generated files `npm run build` rewrote. No `keys` sentence was written, moved or reworded. `kit/test/conformance.js` was not changed: its root and tag test holds for a block, whose mount's outermost element is the block itself, and for the private handle, whose rows mount the whole trigger.

## The runner

- The conformance part runs the components as before, then every block, shell and private component in `elementsFrom` whose manifest has `a11y.keymap` and that `--only` names (a private component is named with its owner's tag, so `block-trigger` runs the handle too). Patterns are not in that list, so they stay out.
- Before a layer item's rows, its page links the CSS the reach lines link: the CSS of `uses.components`, `uses.patterns`, the private components and the item's own file. A private item gets its owner's set plus its own. The page then imports the define file of its tag and of every `block-` or `shell-` tag in its example and its rows' `markup`. The suite page already imports every component.
- The disabled pass runs where a `disabled` prop exists, as before; no layer has one. The tab-stop line and its count run for a layer item only where `a11y.tabStops` is given; no layer gives it. Components are unchanged.
- The FAIL hint names the manifest's real path, and the `time` line counts every kind of item.

## Rows added, and the clause each one exercises

- **`block-index`**: the 2 existing rows, which now run, plus 6 new ones, 8 in all.
  - "Tab enters the rows…": Tab from the search reaches the first row. A second row reaches the row last focused: Down, Down, then Shift+Tab back to the search, then Tab.
  - "Down in the search…": Down from the search reaches the first row. The existing row covers Up.
  - "Escape closes the innermost layer…": with the preview opened by focus, Escape closes it (`previewing` goes false) and focus stays on the row. The innermost layer and the modal dialog clauses are not driven.
  - "Tab from a row with its preview open…": a row whose template holds a `ui-button`. Tab moves into the preview. Tab, Tab leaves the mount, and the preview closes.
- **`block-command`**: 5 rows.
  - "Typing filters…", two rows on the shown-open (non-modal) palette: typing "z" hides "New file" and leaves "Zoom in". Up with nothing active wraps to "Zoom in" and skips the disabled "Zoom out".
  - "Enter runs the active command…": the trigger opens the palette, Down, then Enter. The palette closes and focus is back on the trigger. That `command` fires is not observable to a row.
  - "Escape closes the list…", two rows: Escape on the open list closes it and the palette stays (non-modal markup). The palette opened modally, Down, Escape, then Escape closes it and focus goes back to the trigger.
- **`block-nav-menu`**: 3 rows.
  - "Enter or Space on a summary…", two rows: Enter, and Space, open the panel (`aria-expanded`, the block's `open`). "Closes any other" and "held" are not driven.
  - "Escape closes the open panel…": Escape with focus on the open summary closes the panel, and focus stays on it.
- **`block-trigger`**: 4 rows. Every row has `storage-key=""`, and the panel markup holds a `ui-button`.
  - "Enter, or Space tapped…", two rows: Enter, and Space, open the panel with focus on its button. "Or closes it" is not driven.
  - "Escape closes the panel…": the panel opened by Enter, then Escape closes it and focus is back on the handle. The ui-select clause is not driven.
  - "Space held and an arrow…": `Space+ArrowLeft` moves from bottom-right to bottom. "Over the centre" is not driven.
- **`block-trigger-handle`** (private): 3 rows, each mounting the whole trigger, so activation is visible as `block-trigger:state(open)`.
  - "Enter activates": Enter opens it.
  - "Space tapped activates at key up": Space opens it.
  - "Space held with another key does not activate": `Space+ArrowLeft` moves the place and leaves the trigger closed.

## `keys` lines left without a row (for the orchestrator; not moved, not reworded)

- **`block-index`**, "Enter follows the focused row's link": a navigation. No `expect` field reads the location, and a row would change the conformance page's hash for every later row.
- **`block-command`**, "Enter or a click on the trigger opens the palette: …": a modal. The row was written (Enter on the trigger, then focus in the combobox's text and the state `open`) and its keys and focus lines passed in three engines. The roles line failed in Chromium only: "<ui-button> has no node (ignored) in Chromium's accessibility tree". After the keys the modal dialog is still open, so the trigger outside it is inert to the browser. `roles()` in `kit/test/conformance.js` still marks it, because `shown()` skips `[inert]` and `aria-hidden` but not the content behind an open modal. That is a gap of `conformance.js` beyond its root and tag logic, so it was not changed, and the row was removed.
- **`block-nav-menu`**, "Tab and Shift+Tab move through the links and the summaries…": WebKit's Tab under Playwright skips native links and buttons, as the line itself says of Safari. The rows were written (Tab, Tab from Home to the Company summary; Shift+Tab from Company to Products). They passed in Chromium and Firefox and failed in WebKit, with focus on `body` or on the frame's stop. `Alt+Tab` would mean a different key per engine.
- **`block-nav-menu`**, "Focus moving out of the open item, or a press outside it, closes its panel; so does following a link in it":
  - Focus moving out by a key is Tab or Shift+Tab, which fails in WebKit as above. A Shift+Tab row to Home was written and failed there.
  - A press outside is a pointer.
  - Following a link is a navigation.
- **`block-trigger`**, "Escape while Space is held puts the place back": the state after the keys equals the state before them, so the runner refuses the row ("its expect already holds before the keys"). `before` and `keys` are separate presses, so one Space hold cannot span them.

## Picks (not confirmed)

- The handle's rows mount the whole trigger. The trigger's rows and the handle's rows share one panel markup, written as a `PANEL` constant in each of the two manifests.
- The command rows for typing, Up and the first Escape run on the shown-open (non-modal, `open` attribute) palette and start in the combobox's text. That keeps the trigger reachable in Chromium's tree, for the reason above.
- The tab-stop line for components still runs unconditionally, as before; only layer items are gated on `tabStops`.
- No `tabStops`, `apgPattern` or `keymap` was added to the jig, the App Shell or its sidebar, whose `keys` are empty or hold only the jig's undo line.

## Red proofs

One `expect` in each of the five manifests was broken at once:

| Manifest | Row | Broken to |
|---|---|---|
| index | 1 | focus on switch |
| command | Up | active on zoom-out |
| nav-menu | Space | `aria-expanded` false |
| trigger | the arrow | place left |
| handle | Space | open false |

Then `node scripts/check.mjs --only block-index,block-command,block-nav-menu,block-trigger` printed `FAIL <engine>: <tag> keys follow its keymap` for all five tags in Chromium, Firefox and WebKit (15 FAIL lines), each naming the broken row. The files were restored from copies, then rerun green.

## Checks

- `--only block-index` before any row was added: the existing two rows passed keys, roles and focus in three engines.
- `--only block-index,block-command,block-nav-menu,block-trigger` after the rows: 45 passes for the three lines × five tags × three engines. The only FAILs were the site's "is current" lines before `npm run build`.
- The site after `npm run build`, screenshots of each block sheet's Accessibility part in Chromium at 1280 and 400px: every sheet now prints a Key / Does table. Each `keys` line is a row, and a line with no keymap row has a blank Key cell (index "Enter follows…", command's first line, nav-menu's first and last, trigger's last). The index's "Down in the search…" row reads "Up / Down", in row order. At 400px the table is 480px wide in a 390px box and scrolls in its body, as every sheet's tables do (L-002); the page itself does not scroll sideways.
- `node scripts/check.mjs --static`: exit 0, 398 passes, one `stale` line (the site).
- `npm run check` after the last edit: exit 0, "all checks passed".
  - Passes: 6,682 in all; 2,095 in Chromium, 2,094 in Firefox, 2,094 in WebKit.
  - 0 FAIL, 0 skip, one `stale` (the site).
  - The conformance lines ran 253 rows of 30 items in each engine.
  - Of the proof lines, there are 45 (keys, roles and focus × five tags × three engines).
  - There are 75 "has its tab stops" lines, 25 an engine, one per component: no component's line was lost.
  - The run was repeated after the last edit, which restored the components' unconditional tab-stop line and fixed two comments: the same figures.

## Found

- The site at 400px: the Accessibility part of the command, nav-menu and trigger sheets was a wrapping list of sentences. It is now a Key / Does table 480px wide in a 390px box, which scrolls in its body and is cut at the viewport until it is scrolled. That is the site's rule for every table (L-002), but this layer is what brought it to those three sheets. The handle has no page of its own on the site.
- Sentences that are now stale, and that this layer may not edit:
  - the header of `kit/test/conformance.js`, which says "for every component";
  - `kit/blocks/CLAUDE.md`, item 7, which lists the lines `--only block-<id>` runs and leaves out conformance;
  - `docs/STATE.md`:
    - "no line runs a layer's keymap" and "a layer manifest (block, shell) is not held to the keymap rule", in Known gaps (the second still holds: nothing is required);
    - "neither manifest has … `a11y.keymap` rows", on the blocks;
    - "The index block's keymap is not run".
- The modal gap in `roles()` (above) is a finding for whoever owns `kit/test/conformance.js`.

## Not verified

- The `time` lines say 23 layer rows ran in 0.1 to 0.6 s an engine, which looks low, as STATE notes for the components. The red proof shows that the rows run and bite.
- The nav menu's Tab behaviour in a real Safari, and Chromium's tree for the command palette opened modally, beyond the failing row above.
