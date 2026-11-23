# parity: the plan

The planner's plan of 2026-11-23 for parity with Aria UI's component list, as returned: about 21 lanes. Since it was written the user closed Q2 (the shell's lengths are tokens, `tokens/shell/`) and Q14 (no shadow; the modal index is built), and another lane is making `check` find every `kit/test/*.test.js` by itself, which is part of L1 here.

GOAL: Reach parity with Aria UI's 58 entries. Each one is sorted into the kit as built, a new WAI-ARIA component, a recipe, a block or a shell part, or is marked not needed or blocked. Every new interactive component is built on shared core behaviour and is held by a conformance gate in three engines. The parts the pages goal needs land first.

QUESTIONS: none. The user is away, so the record's preference is taken wherever the record has one. Each such choice is listed under "Picked, not confirmed". The questions that only the user can answer are listed under "For the register".

I read the files on `main`, not those in this worktree. The fetched list has exactly 58 links.

## The 58, sorted

| Bucket | Count | Aria UI entry → here |
|---|---|---|
| Exists | 15 | button → `ui-button`; button-group → `ui-join`; card → `ui-card`; checkbox → `ui-checkbox` (no indeterminate state); input → `ui-input`; input-group → `ui-input`'s affix, kbd and switch parts plus `ui-join`; label → `ui-field`; radio → `ui-radio-group` and `ui-radio`; select → `ui-select` (no multiple, no submenus); slider → `ui-slider` (no second thumb, not vertical, not mirrored in RTL); spinbutton → `ui-number`; switch → `ui-switch`; textarea → `ui-textarea`; toggle → `ui-button[aria-pressed]` (the id `toggle` is taken by the base folder); dialog → the dialog recipe (D29). The feature gaps go to "Known gaps": parity means the list, not every feature. |
| New component | 23 | accordion, avatar, calendar, carousel, combobox, context-menu, datepicker (`ui-date-picker`), disclosure, dropdown-menu (`ui-menu` with `ui-menu-item`), grid, hover-card, input-otp (`ui-otp`; it has no SMS autofill, a loss D22 already accepts), listbox, menubar, popover, progress, spinner, splitter, tabs (`ui-tabs`, `ui-tab`, `ui-tab-panel`), toggle-group, tooltip, treegrid, treeview (`ui-tree` with `ui-tree-item`) |
| Recipe | 14 | alert-dialog (a variant of the dialog recipe), drawer (`dialog.drawer`), form, empty (the user's word); table (`table.table`), badge (`span.badge`, which also covers tags and counts, per `docs/page-structure.md`); kbd, separator (`hr.separator`), skeleton, alert, breadcrumb, pagination, item, toast (`kit/recipes/toast/` plus `kit/core/toast.js`) |
| Block | 2 | command (`block-command`, the user's word); navigation-menu (`block-nav-menu`; the user said "shell part or block") |
| Shell part | 1 | sidebar: it exists as `shell-app-sidebar`. Its collapsible icon rail waits for Q2. |
| Not needed | 2 | aspect-ratio: CSS `aspect-ratio` on any element already does this, so there is nothing to own. scroll-area: native scrolling is already accessible, and custom scrollbar parts would mean script redoing the platform. |
| Blocked | 1 | upload: it needs a native `<input type="file">`, which is an exception to D22, and it does uploads over the network. Both are the user's to decide. |

15 + 23 + 14 + 2 + 1 + 2 + 1 = 58.

## STEPS (lanes)

These rules hold for every lane:
- Each lane is one worktree made by `node scripts/loop.mjs start`.
- Lane agents run only `npm run check:static` and `node scripts/check.mjs --only …`.
- Each lane writes `docs/loops/<slug>/result.md`.
- Owners of core and interactive work are general agents with `model: "opus"`; recipe and display work goes to a `builder`.
- Core lanes and pilots get full contracts. Siblings are written as deltas from their pilot.

### Wave 0, inline by the orchestrator before any lane starts
These are faster to do than to brief.
- **Marks.** Add `CARET_DOWN`, `CARET_RIGHT`, `CARET_LEFT`, `X`, `DOT` and `CIRCLE_NOTCH` to `kit/components/icon/marks.js`, as Phosphor 2.1.1 regular path data.
- **Registry sections.** Seed `kit/components/registry.ts` (imports and the array) and `kit/recipes/registry.ts` with one `// <family>: begin` and `// <family>: end` pair per lane. Each pair is separated by its own lines, so lanes' appends never touch.

### L1 `conformance-harness` (the first lane; medium risk, one review)
- **Folder:** `kit/` (test). **Files:** `kit/test/suite.js`, `kit/test/beforechange.test.js`, `kit/test/cases.js`, `kit/manifest.ts`, `scripts/check.mjs`.
- **Contract:**
  - `State` gains an optional `drive`: either `{ keys: string[], start?: string }` (Tab into the case, then those keys) or `{ attrs: Record<string,string> }`. The claim is `:state(<name>)` on the root.
  - `cases(manifest)` uses `drive` when `STATES` has no entry, and adds each `examples[].markup` as a case for components outside the frozen list of 18.
  - `check.mjs` passes every `kit/test/*.test.js` to the suite page (`?files=`). `FILES` sets the order, and the others follow in name order.
  - `beforechange.test.js` imports `./beforechange/<id>.js` for each registry id whose class has a `static agent` with a `key` and that no family covers.
- **Proof:**
  - A static line, `every kit/test/*.test.js runs`, closes the known gap. It is made to fail once with a stray file.
  - The full check keeps the same sorted `pass` lines as before, plus the new line.
  - A fixture component in `scripts/check.mjs`'s fixtures that has a `drive` state and no `STATES` entry reaches its state.
- **Depends on:** none. **Effect on other lanes:** no later lane edits `suite.js`, `cases.js` or `beforechange.test.js`.

### L2 `conformance-gate` (medium risk, one review; must merge before any pilot)
- **Folder:** `scripts/`. **Files:** `kit/manifest.ts`, `scripts/check.mjs`, `scripts/lib.mjs` (the catalog), `kit/catalog.json`, `kit/catalog.md`, `kit/test/conformance.js` (new: a page module that imports nothing, like `cases.js`), `kit/core/agent.js` (`BY_CONTENT` gains `tab`, `menuitem`, `menuitemcheckbox`, `menuitemradio`, `treeitem`), `kit/components/select/select.manifest.ts` and `kit/components/radio-group/radio-group.manifest.ts` (back-filled as the proof).
- **Contract** (in `kit/manifest.ts`):
  ```ts
  a11y: { role; name; keys: string[];
    pattern?: { name: string; url: string } | null;   // the APG pattern page
    tabStops?: number;                                 // Tab stops inside the example
    keymap?: KeyRow[] }
  type KeyRow = { says: string /* one of keys, word for word */; markup?: string; start: string /* selector in the host, or 'tab' */;
    before?: string[]; keys: string[];
    expect: { focus?: string; active?: string; attrs?: Record<string, Record<string, string|null>>; states?: Record<string, boolean>; changes?: number } }
  ```
  - `pattern`, `keymap` and `tabStops` are required for any component outside the frozen 18 whose role is interactive. That exemption list may only shrink.
  - Every `keys` line must be the `says` of at least one row.
  - The catalog carries `pattern` and `keys`, but not the rows.
- **Lines in `check.mjs`** (each made to fail once):
  - Static:
    - The schema itself.
    - Each component outside the 18 has `kit/test/<id>.test.js`, with a test whose name contains `geometry at 10, 14 and 22px`.
    - A class with a `key` has `kit/test/beforechange/<id>.js`.
    - `anchor syntax inside the floor`: no `position-anchor: normal`, and no block or inline keyword of `position-area` (`STATE`, "Settled").
  - Per engine, as their own bounded part after reach, 20 s per component:
    - `ui-<id> keys follow its keymap`: each row runs on a fresh mount with trusted keys through `drive`. Then every row runs again with `disabled` set, and nothing may change or open.
    - `ui-<id> roles are named and owned`: every element whose role needs a name has one, read from the AX tree in Chromium and from the element elsewhere. The ARIA required-owner pairs hold (menu with menuitem, tablist with tab, listbox with option, tree with treeitem, grid with row and gridcell), and every `aria-controls`, `-activedescendant`, `-describedby` and `-labelledby` resolves. This runs after every row too.
    - `ui-<id> has its tab stops`.
    - After each row, focus is visible: a non-`none` outline on the focused element, or `:state(active)` on the active descendant.
- **Proof:** the back-filled select and radio-group keymaps are green in three engines, and each new line goes red on a broken fixture.
- **Depends on:** L1.

### Core lanes (each high risk, one review each; none waits for another)
- **L3 `core-popup`.** Files: `kit/core/popup.js`, `kit/test/popup-anchor.test.js`. Depends on L1.
  - Exports:
    - `anchorPopup(popup, anchor) → release`. It gives both elements one unique name, `--ui-anchor-<n>`, from a module counter. It is set as `anchor-name` on the anchor (appended to any name the author wrote) and `position-anchor` on the popup, and `release` restores both.
    - `showPopup(popup) → Promise<void>` and `hidePopup(popup) → Promise<void>`. Each resolves at `toggle`.
    - `onToggle(popup, (open, event) => void) → off`. This includes the browser's own light dismiss.
  - The header states what the CSS must carry: `position-area` with physical keywords only, `position-try-fallbacks: flip-block`, and a cap set by the area.
  - **First task:** look up in MDN browser-compat-data: an `anchor-name` written after layout, `anchor-scope`, `showPopover({source})`, `popover="hint"`, `position-visibility` and `anchor-size()`. If no design anchors to any trigger within Chrome 129, Firefox 147 and Safari 26, stop and report: that is a floor question.
  - Proof: a popover under a button at 10, 14 and 22px, with the gap read from a probe; the flip near the viewport edge; following a scroll with no listener; two popups each with its own anchor; release.
- **L4 `core-lists`.** Files: `kit/core/roving.js`, `kit/core/typeahead.js`, `kit/test/roving.test.js`, `kit/test/typeahead.test.js`, `kit/components/radio-group/radio-group.js`. Depends on L1.
  - Exports:
    - `roving(root, { items, orientation: 'vertical'|'horizontal'|'both', wrap=false, page=10, mode: 'focus'|'active', active?: {get,set}, onMove?, disabled? }) → cleanup`, a `this.use` behaviour. `focus` mode gives one tabindex 0 among items. `active` mode keeps focus on the root and names the item through `active.set`. Both skip disabled items, support Home and End, and use the logical arrows in RTL.
    - `gridNav(root, { rows, wrap=false, onMove }) → cleanup`: arrows, Home and End within a row, Ctrl+Home and Ctrl+End, Page by rows.
    - `typeahead(root, { items, label?, onMatch, timeout=500 }) → cleanup`. This is the select's rule: match from the first item, the same character again steps from the active item, and Space belongs to a live string.
  - The radio group moves onto `roving` (wrap, focus mode, `onMove` clicks). The select stays.
  - Proof: the radio-group tests and its L2 keymap pass unchanged, and the radio beforechange rows are unchanged.
- **L5 `core-disclosure`.** Files: `kit/core/disclosure.js`, `kit/test/disclosure-core.test.js`. Depends on L1.
  - Export: `disclosure(trigger, { target, open: () => boolean, toggle: (event) => void, disabled? }) → cleanup`.
  - Proof: it writes `aria-expanded` as true or false whenever `open()` changes, and `aria-controls` (making an id when the target has none) but never over the author's. A click calls `toggle`.
- **L6 `core-dismiss`.** Files: `kit/core/dismiss.js`, `kit/test/dismiss.test.js`. Depends on L1.
  - Export: `dismissable(layer, { anchor?, onDismiss(reason: 'escape'|'outside'|'focus', event), escape=true, outside=true, focus=true }) → cleanup`.
  - There is one stack per document. A layer opened from inside another is its child. Escape reaches only the topmost layer and is prevented. An outside press closes a layer and its children. Focus leaving a layer, its anchor and its children closes it.
  - Proof: a layer inside an open modal dialog takes Escape and the dialog stays open, in three engines.
- **L7 `core-live`.** Files: `kit/core/live.js`, `tokens/reset.css` (a visually hidden `[data-kit-live]` rule, with every value 1px or less), `kit/test/live.test.js`. Depends on L1.
  - Export: `announce(message, { politeness='polite'|'assertive' }) → Promise<void>`. There is one region per politeness, made on first use. It moves into the topmost open modal dialog, because outside one it is inert. A repeated message is announced again.
  - Proof: the text, the repeat and the modal case, with the region read from Chromium's AX tree. `reset.css` still loads alone.

### L8 `recipes-pages` (low risk, gate only, plus one review because the pages goal leans on it)
- **Folder:** `kit/recipes/`. **Files:** `table/`, `badge/`, `kbd/`, `separator/` (the CSS and manifest of each), `kit/test/recipe-<id>.test.js` for each, and its section of `kit/recipes/registry.ts`.
- **Contract:**
  - `table.table`: ruled rows in `--color-line` at `--border`; cells padded by `--margin` and `--text-edge`; `td[data-figure]` uses tabular figures and is end-aligned; a `th[aria-sort]` shows a caret.
  - `span.badge`: `--nested-height` tall, `--margin` inline padding, `--nested-radius`, Label text, with `data-tone="accent|bad"`.
  - `kbd.kbd`: the `ui-input` kbd values.
  - `hr.separator`: vertical with `[aria-orientation=vertical]`.
  - No new number anywhere.
- **Proof:** each recipe's headless line and its geometry at 10, 14 and 22px. **Depends on:** none (an owner and three helpers).

### Families (pilot, then the pilot's review must pass, then siblings by parallel helpers in the lane's worktree)
- Every component lane writes the class, the define file, the CSS opening with its `/* tokens */` block, a manifest on the schema with `a11y.pattern`, `keymap` and `tabStops`, `kit/test/<id>.test.js`, and `kit/test/beforechange/<id>.js` where it holds a value. It appends to its section of the registry.
- Every component is `status: "experimental"`.
- The kinds are existing ones only.

**F1 `overlays`.** Depends on L2, L3, L5, L6, plus L7 for the toast.
- **Pilot `ui-popover`:**
  - The basics: UIElement; kinds `surface`; role `dialog` (not modal); `rules: needs-name`.
  - Props: `for` (the trigger's id, required); `open` (a property only; it is state, not a change key); `side` with values `below|above|start|end`, default `below`.
  - The element is the popover (`popover="auto"`), anchored to `for`. The trigger gets `aria-expanded`, `aria-controls` and `aria-haspopup="dialog"`.
  - Behaviour and keys: activating the trigger toggles it. On open, focus goes to the first focusable inside. Escape and an outside press close it, and focus returns to the trigger. Focus leaving closes it.
  - Events: the platform's `beforetoggle` and `toggle`. `static agent` is `{ component: 'popover', state: ['open'], actions: ['close'] }`.
  - Look: `--surface-padding`, `--surface-radius`, `--border`, an offset of `--margin`; paper, edge and ink; no shadow; capped at `100vw − 2·--page-margin`.
  - Its test: placement from a probe at three sizes, the flip, inside a modal dialog, two instances on one page, the pointer path.
- **Siblings, as deltas from the pilot:**
  - `ui-tooltip`: `popover="manual"`; role `tooltip`; appends its id to the trigger's `aria-describedby`; opens on hover and focus with no delay; is hoverable through a bridge made from the offset; Escape closes it alone (`dismissable`); accepts text only; takes no focus.
  - `ui-hover-card`: opens on hover and on focus of the trigger, and closes when the pointer leaves both, across the same bridge.
  - Toast recipe: the author writes `section.toasts` once. `await toast(content, { action?, timeout? })` resolves to `'action'|'dismiss'|'timeout'`. It has no timeout unless one is given, uses `announce()`, and is offset `--page-margin` from the corner. Proof: it is announced and operable over an open modal dialog.

**F2 `menus`.** Depends on L2, L3, L4, L5, L6.
- **Pilot `ui-menu` and `ui-menu-item`:**
  - `ui-menu`: UIElement; kinds `control`; role `menu`; `popover="auto"`; props `for`, `open` (property; state) and `side` (`below|end`, where a submenu takes `end`). Methods: `openAt(x, y)`, which places it at a point through the existing `--popup-x` and `--popup-y` channels, plus `setOpen`, `close` and `items()`. It accepts menu items, `hr` and `div[role=group]`.
  - `ui-menu-item`: kinds `option`, `control`. `type` is `item|checkbox|radio` and gives the role. Props: `checked` (a change key: `proposeChange('checked')`, reason `item-press`), `value` and `disabled`. It creates its mark part, and a chevron part when it holds a submenu `ui-menu`.
  - Keys (APG Menu Button and Menu): Enter, Space or Down on the trigger opens on the first item, Up on the last. Up and Down wrap; Home, End and typeahead work. Enter activates and closes. Space on a checkbox or radio item toggles it and the menu stays open. Right opens a submenu; Left and Escape close it back to the parent. Escape returns focus to the trigger. Tab closes the menu.
  - Focus is `roving` in focus mode with wrap. Rows are `--control-height` tall with the select list's padding, corner and tint for the active row.
- **Siblings, as deltas:**
  - `ui-context-menu`: UIElement around an author `[data-part=target]` and a child `ui-menu`. `contextmenu` and Shift+F10 call `openAt`.
  - `ui-menubar`: role `menubar`; horizontal `roving` among its items, each owning a `ui-menu`; Down opens; Left and Right move between open menus.

**F3 `disclosure-views`.** Depends on L2, L4, L5.
- **Pilot `ui-disclosure`:**
  - UIElement; kinds `group`; author parts `summary` (which may sit one level down, inside a heading) and `panel`.
  - `open` is a change key: `proposeChange('open')`, reason `press`, then `input` and `change`.
  - The summary gets role `button`, a tab stop, `press` and `disclosure()`. The panel is `hidden` while closed. It creates a `CARET_DOWN` part.
- **Siblings, as deltas:**
  - `ui-accordion`: a group of `ui-disclosure` with `multiple` (default false). Opening one closes the others by a silent property write. It has no key of its own.
  - `ui-tabs`, `ui-tab`, `ui-tab-panel`: an author `[data-part=list]` of `ui-tab`, then the panels. `value` is a change key with reason `list-navigation`. Automatic activation; horizontal `roving` with wrap. The selected tab has a tint ground, and a `--border` rule in line colour sits under the list.
  - `ui-carousel`: APG tabbed carousel with no auto-rotation. Author slides sit in `[data-part=slides]` with scroll-snap. It creates previous and next controls and a picker. `value` (the slide) is a change key. `aria-live="polite"` sits on the slides.

**F4 `lists-pickers`.** Depends on L2, L3, L4, L6.
- **Pilot `ui-listbox`:**
  - UIFormElement; kinds `form-control`, `control`; focus in `active` mode, like the select.
  - It accepts `ui-option` at any depth. Props: `name`, `value` (property), `defaultValue` (the `value` attribute), `multiple`, `disabled`, `required`.
  - Single mode: selection follows the active option, reason `list-navigation`. Multiple mode: Space toggles, Shift with an arrow extends, Ctrl+A selects all. Page keys move 10. Typeahead works.
  - Its height is capped at the select's eight rows.
  - **It also moves `SelectContext` into `kit/components/option/context.js`, with an `isSelected(option)` member.** `select.js` re-exports it, and `option.js` reads `isSelected`. The proof is that `kit/test/select.test.js` and the select's keymap pass unchanged.
- **Siblings, as deltas:**
  - `ui-combobox`: UITextElement with an author list of `ui-option` in a popup anchored by `core/popup`; `aria-autocomplete="list"`; filtering by `hidden`.
  - `ui-toggle-group`: UIElement over author `ui-button`s; `value` with `multiple`; it writes `aria-pressed`.
  - `ui-calendar`: UIElement; a `gridNav` grid of created spans, each cell `--control-height` square; the value as ISO `yyyy-mm-dd`; `min`, `max` and `week-start` (default 1, Monday); day names from `Intl` in the document's language.
  - `ui-otp`: UITextElement; `length`; slot cells `--control-height` wide.
  - After calendar and combobox: `ui-date-picker`, a UITextElement taking typed ISO text, with a created `ui-calendar` part in a popup.
  - **The pilot owner first adds all three text tags to `kit/components/text/text.css`, in one edit.**

**F5 `structures`.** Depends on L2, L4, L5.
- **Pilot `ui-tree` and `ui-tree-item`:**
  - The tree has role `tree` and `value` (a change key). Each item has role `treeitem` and `expanded` (a change key), plus `value` and `disabled`. Child items sit in an author `[data-part=group]`.
  - Focus is `roving` without wrap over the visible items. Right expands or moves to the first child; Left collapses or moves to the parent. Enter and Space select. Typeahead works.
  - `aria-level`, `-setsize` and `-posinset` are written. Each level indents by `--slot + --gutter`.
- **Siblings:** `ui-grid` (role `grid` on the author's native `<table>`, with `gridNav` over the cells); then `ui-treegrid`, which adds row levels and expansion.

**F6 `displays`.** Depends on L2.
- `ui-avatar` (builder): an author `img[data-part=image]` with fallback text; `:state(fallback)`; `--control-height` square, `size=sm` taking `--nested-height`; `needs-name`.
- `ui-progress` (builder): role `progressbar`; `value` and `max`; indeterminate when there is no value, shown with no motion; the slider's track tokens.
- `ui-splitter` (opus owner, high risk, reviewed): author parts `start` and `end`, and a created `handle` with role `separator`. `value` (0–100) is a change key with reasons `drag` and `step-key`. Props `min`, `max`, `step` (1) and `orientation`. The hit area is `--gutter` and the line `--border`.
- `ui-spinner` waits for the timing answer.

### Later lanes
- **L9 `recipes-rest`** (one review). Depends on none. Alert, breadcrumb, pagination, item, empty, form and skeleton (no shimmer); `dialog.drawer`, built to content width until a width is chosen; and alert-dialog, added to `kit/recipes/dialog/` as an `alertdialog` example with focus on the safe action.
- **L10 `block-command`.** Depends on F4. A combobox and listbox inside the dialog recipe.
- **L11 `block-nav-menu`.** Depends on F3 and L6. The APG disclosure navigation menu.
- **L12–L14 `demo-<wave>`** (builders, low risk): demo cards and links after each wave.
- **L15 `choices`.** After the families. Adds to `kit/choices.ts`: menu or select, tabs or radio group, tooltip or `aria-label`, combobox or select, toggle group or radio group, listbox or select. Then the `avoid` entries in the new manifests.

## PARALLEL
- **Wave 0:** L1 alone, which is short. Then L2 to L8 together.
- **Wave 1:** once L2 and its core lanes have merged, the five pilots (F1 to F5), F6, L8 if still running, and L9.
- **Wave 2:** each family's siblings start as soon as its own pilot's review passes.
- **Wave 3:** L10, L11, L15 and the spinner.
- **What the pages goal needs:** L8, F1 complete and the F2 pilot. It can start after Wave 2's F1 and does not wait for F3 to F6.
- **Size:** about 21 lanes (including the spinner lane, after the timing answer) and about 85 agent runs:
  - about 23 owners;
  - about 23 helpers;
  - about 27 reviews;
  - about 10 fix rounds;
  - up to 2 replans.

## Folds, by the orchestrator at each merge
- **Registries:** the lane's own section only, already written in the lane. At the finish of each wave, the version, D32 (parity, the popup base, the conformance gate), `docs/STATE.md` and the colour manifest's `contrast` pairs for any new pair. A new pair is ink on tint for a badge, or muted on track for a skeleton.
- **After the core lanes, `kit/CLAUDE.md` line 12:** append "; core/popup.js, roving.js, typeahead.js, disclosure.js, dismiss.js, live.js: behaviours a component mounts with this.use (each header is its surface)". Line 70: append "`roving()` gives a composite one tab stop."
- **After L1 and L2, `kit/CLAUDE.md` line 52:** append "If it takes focus: `a11y.pattern`, `keymap`, `tabStops`, which check drives in three engines." Line 54: replace "(a new file goes in the list in `test/suite.js`; helpers come from `test/harness.js`)" with "(found by check, as is `test/beforechange/<id>.js`; helpers in `test/harness.js`)".
- **After L1 and L2, `scripts/CLAUDE.md` line 56:** replace it with the conformance lines. It only repeats a known gap that `STATE` already holds. Line 17: add "conformance" to the `--only` list.
- **After the first pilots, `kit/CLAUDE.md`:** merge line 21 (`test/`) into line 13, then split line 51 in two. The new line reads: "For a popup or a composite copy `popover/`, `menu/`, `disclosure/`, `listbox/` or `tree/`."

## Picked, not confirmed (one new register entry)
- **Parity scope:** the sort above. Feature gaps of components that exist are recorded, not built. The select stays on `place` and `anchored`; moving it would cost `data-side`, `--popup-space` and `--popup-width`, `popup.test.js`, the jig's Solve line, the reach cases and the IntersectionObserver close.
- **Structure:**
  - Disclosure is a component, not a `<details>` recipe, because APG puts its buttons inside headings.
  - Toast is a recipe with a script, following the dialog's precedent.
  - The live region's CSS lives in `reset.css`.
  - The context menu wraps a `ui-menu`.
- **Change keys:**
  - These are change keys and get `beforechange` rows: disclosure `open`, menu item `checked`, `value` on tabs, toggle group, listbox, tree, carousel, splitter, calendar, combobox, otp and date picker, and tree item `expanded`.
  - These are state, not change keys: the `open` of popover, tooltip, hover card and menu.
- **Defaults:** focus and wrap modes per component as listed; tooltip with no delay; the hover bridge; accordion `multiple=false`; tabs with automatic activation; calendar with Monday and ISO dates; date ranges, a multi-select combobox and carousel rotation deferred.
- **Kinds:** popups take `surface`, items take `option` and `control`, displays take `part`.
- **The gate:**
  - The keymap schema exempts the frozen 18, a list that only shrinks.
  - L2's floor-syntax list starts from `STATE` line 103 and is corrected from what L3 looks up.
- **Process:**
  - Registry sections are seeded so each lane writes its own lines. This departs from the skill's "no lane writes a registry" rule, because `--only` needs the id to be in the registry.
  - No shadow on any overlay, in line with Q14.

## For the register (the user's)
1. **Popup widths** (tooltip, popover and hover card, menu, toast, drawer). Each is built to `max-content` capped at `100vw − 2·--page-margin` until chosen. Candidates, with H = 4F − 26:

   | Candidate | Line | At 10px | At 14px | At 22px |
   |---|---|---|---|---|
   | 8H | 32F − 208 | 112 | 240 | 496 |
   | 9H | 36F − 234 | 126 | 270 | 558 |
   | 10H | 40F − 260 | 140 | 300 | 620 |
   | 12H | 48F − 312 | 168 | 360 | 744 |
2. **Timing inputs** (D27): tooltip delay, hover-card open and close delay (`docs/page-structure.md` has an unconfirmed 150 ms), toast duration, the spinner's period, and the motion of an indeterminate progress bar and a skeleton.
3. **Status colours** (success, warning, info) beyond the 11 roles, for alert, badge and toast.
4. **New manifest kinds** (`manifest.ts` says to ask), for example `overlay` and `status`.
5. **Upload:** a native file input as a D22 exception, and whether the kit makes network requests at all.
6. **Engine floor, only if L3 reports it:** raise it, or take a structural anchor design.
7. **Already open and touched by this goal:** Q2 (the sidebar rail, drawer width) and Q14 (shadow).

## RISKS
- **The anchor floor.** STATE's "Settled" section (the floor look-up, line 103) lists anchor features that came after D29's floor. L3 can stop the overlay and menu families until question 6 is answered.
- **The kit suite's 60 s bound.** About 35 keymaps across three engines will not fit inside it, so they run in their own bounded part. WebKit's locked-screen mouse gap (from "Not verified") hits the hover and pointer tests in F1, F3 and F6.
- **The select.** F4's context move touches `select.js`, the component with the most unguarded lines ("Known gaps"). Its test file and keymap are the guard, and it is reviewed.
- **Live regions and toasts outside a modal dialog are inert.** L7 and the toast lane each prove the modal case.
- **Layer rules.** Recipes cannot import `shared.js`, so all shared behaviour lives in `kit/core`. Two typeahead implementations remain (the select's and core's) and are recorded as a gap.
- **Generated-file conflicts.** These are settled by `loop.mjs sync`. Full checks run one at a time, so the gate queue sets the pace.
