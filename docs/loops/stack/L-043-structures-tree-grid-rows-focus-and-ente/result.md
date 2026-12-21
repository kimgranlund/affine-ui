# L-043: result

Status: record.

Eight items of the picks review, built in the main checkout at ec7aad0, uncommitted. Each section says what changed, its tests and the mutations run (each mutation restored after). The check's result, the screenshots read, the picks and what is now false in `docs/STATE.md` are at the end.

## 2. Tabs

- Built: when the selected tab is removed, hidden, disabled or given another value and another tab is selected, `ui-tabs` fires `input` then `change` (`announce('commit')`, as a pick does) with no `beforechange`: the tab is gone, so there is nothing to refuse. Where the written value named the tab that went, the new tab's value is written, so that tab coming back does not take the selection again. A tab added, a property write, a value that names no tab, and that tab arriving later fire nothing.
- Test: "the selected tab removed, hidden, disabled or revalued fires input then change…" (three engines). Mutations: the `announce` line deleted, red in three engines; the write of the new value deleted, red.
- Changed test: "a tab or panel disabled…" said a re-enabled tab is selected again; it now stays on the moved selection.

## 5 and 6. Progress and spinner, and two motion tokens

- `tokens/motion`: two new constants, `--motion-busy-duration: 1s` (one cycle of a busy mark: the spinner's 1s turn, moved here unchanged) and `--motion-busy-reduced-duration: 3s` (the same under reduced motion), each with guidance. 3s is the builder's pick, not the user's.
- `ui-spinner`: under `prefers-reduced-motion: reduce` the ring turns a turn per `--spinner-reduced-turn-duration` (new property, default the reduced busy cycle, 3s) instead of stopping. `--spinner-turn-duration` now defaults to `var(--motion-busy-duration, 1s)`: same value.
- `ui-progress`: indeterminate, the dashes march to the inline end (an animation of the fill's `background-position`, one dash and gap per `--progress-duration`, 1s; leftward under rtl), slower under reduced motion (`--progress-reduced-duration`, 3s). No box moves; the percentage is read as before.
- `scripts/check.mjs`: the spinner's motion line now wants a 1000 ms turn and a 3000 ms turn under reduce; a new progress line wants the march at 1000 and 3000 ms and reads two pixels, half a dash and a dash and a half in: a dash and a gap at the start, swapped half a period on. The reach lines run a second pass under `prefers-reduced-motion: reduce` for the names the plain pass did not reach (the two reduced periods), so a property read only under a media query is still held.
- Mutations (three engines): the spinner's reduced rule emptied, the progress reduced rule emptied, the rtl reverse removed, the march removed: each red on its line (and on both reach lines).
- Fixed on the way: Firefox painted each dash of the old `repeating-linear-gradient` far narrower than its stops (about 16px of 44 at 54px text, with or without the animation; an older fault). The fill is now one tile, a dash and a gap (`linear-gradient` at 50%, `background-size` two dashes, `repeat-x`), which Firefox paints whole; the check's pixel line reads half a dash and a dash and a half in, a dash and a gap, swapped half a period on. The headless test reads the tile's size (12px at 16px).

## 4. Calendar and date picker

- Built: the first and last weeks show the days of the months before and after, their numbers in the **faint** text role (`--calendar-outside-fg`, new, default `var(--color-faint, darkgray)`), with no hover ground and a default cursor. They stay `aria-hidden`, with no name, date or selection, and now with **no tabindex**, so a press neither focuses nor chooses one; the keys reach that day in its own month as before. Not selectable is the builder's pick. The date picker's popup is the same `ui-calendar` and follows; its test now reads the dimmed days.
- Tests: "the month is drawn…" now wants the twelve numbers (26 to 31, 1 to 6) drawn with no tabindex, name, date or selection; new "a day of another month is dimmed in the faint role, takes no hover, and a press on it neither focuses nor chooses it". Mutations: tabindex -1 kept on other months' days (red in both tests, three engines); the faint colour dropped (red, and the reach lines); the no-hover rule dropped (red, three engines).

## 7. App shell landmarks

- Chosen: native elements where HTML has them. The author's `<header>` in `shell-app` is already the page's **banner** and `<main>` its **main** (the shell is no sectioning element); nothing is added to either. The private sidebar is a **complementary** landmark through ElementInternals (an author's role wins), so its head and foot, which sat outside every landmark, are inside one; the named `<nav>` in its body stays the navigation landmark inside it. Not `navigation` on the sidebar, which would double that nav.
- Not doubled: inside an `article`, `aside`, `main`, `nav` or `section` (or an element with those roles) the sidebar takes no role, the rule a native header follows to stop being a banner; so a shell drawn inside the site's main (its specimen) adds no landmark. Read at every connect, a move in one task too (`connectedCallback`, since a move runs no `connected()`).
- Test: "landmarks: the sidebar is complementary where…" (three engines). Mutation: the role set whatever the ancestors: red in three engines. The landmark itself is read from the internals, not from an accessibility tree.
- Not confirmed: complementary, and the header's rule for when it applies, are the builder's picks. `kit/shells/CLAUDE.md` rule 4 still says a shell's parts take no role unless the manifest says why; the sidebar's manifest says why, so the sentence holds.

## 1. Tree grid

- Built: each drawn body row takes focus (the APG treegrid pattern's row focus; its key table was read on 2026-11-25), and its cells still do. `ui-treegrid` overrides `cells()` so each body row leads its cells; `gridNav` (`kit/core/roving.js`) learned a row's **lead** (a `tr`, or role row, first in its row): it is in no column, so the header and body columns still line up. On a row: Right opens a closed parent, else moves to the row's first cell; Left closes an open parent, else climbs to the parent row; Enter opens or closes a parent, once while held; Down and Up go to the next and previous shown row, Home and End (and with Ctrl) to the first and last, Page Down and Page Up ten rows. On a row's first cell Right still opens a closed parent (kept), and Left goes back to the row (it no longer closes or climbs). Other cell keys are unchanged.
- When a parent closes with focus on a row under it or in one of its cells, by any path (a key, a click, an action, **and now a property write**), focus moves to the parent row, or the nearest shown row above it. Before, it went to the parent's first cell, and after a property write wherever `ui-grid` put it.
- The focused row draws the kit ring on its own edge (`tbody > tr:focus-visible`, offset 0). The tab stop is the row or cell last focused, else the header's first cell.
- `tabStops` in `roving.js` takes a `still` flag, on for `gridNav` only: a re-run that finds the same items and the same stop writes nothing. Without it a treegrid in a `ui-grid`'s cell with a row focused hangs the page (the outer grid keeps the row at -1, the inner writes 0 back for ever): proven, the suite stalls at 20s in three engines with the guard off.
- `kit/test/beforechange/treegrid.js`: "Left on an open parent's first cell" became "Left on an open parent row"; new rows "Enter on a closed parent row" and "Left on an open parent's first cell goes to the row and closes nothing". The first full run was red on the two old rows in Chromium only (the file was edited while it ran); the partial run after is green.
- Tests: the keymap (22 rows, 12 new), and in `kit/test/treegrid.test.js` the rewritten Right/Left, rtl, table-dir and own-dir tests, the focus-on-close test (now with a property write), new "rows take focus…" (ring, tab stop, Tab out and back, held Enter, Home, End, Ctrl+End, Up, Enter on a cell or leaf), "Up and Down from a header cell … keep the column", and "a treegrid in a ui-grid's cell, with a row focused, settles". `kit/test/grid.test.js`: Enter into a nested treegrid now lands on its first row (its first focusable item), then Right reaches its first cell.
- Mutations (three engines): the lead's "back from the first cell" line removed (five tests and the keymap red); the Enter branch removed (keymap red); the focus-on-close effect's focus removed (red); the `still` guard off (the suite stalls); the held-Enter `repeat` guard removed (red).
- Against the APG treegrid pattern's table (read 2026-11-25), as the brief asked: Left on a collapsed or leaf row climbs to its parent row (the APG: "focus does not move"; the brief: "or go to the parent row"), and Right on a closed parent's first cell opens it (the APG moves one cell right; the brief: keep the cell keys that exist).
- Picks, not confirmed: Right on a first cell still opens; Left on a first cell no longer closes; Enter on a leaf row does nothing; Down and Up on a row skip the header row; Enter from an outer grid's cell into a treegrid lands on its first row (its first focusable item).
- Gaps: `ui-grid`'s recovery (`#recover`) knows cells only, so a focused row the author removes or hides by a script is not given focus back (a row folded by the treegrid is, by the effect above). `kit/components/grid/` was out of scope and is unchanged.

## 3. Nav menu

- Arrow keys, the APG disclosure navigation example's optional keys (its key table read on 2026-11-25): on a link or a summary, Down and Right (Left under rtl) go to the next item of its list, Up and Left to the previous, stopping at the ends; Home and End to the first and last; Down or Right on the summary of an **open** panel goes to its first link. Focus only: the Tab order is unchanged and no tabindex is written. The brief named roving; `roving()` in focus mode would take every item but one out of the Tab order, which the block's contract and the APG example keep, so the behaviour was built with a plain keydown handler instead. Down on a **closed** summary moves on and opens nothing, as the APG example's table says ("If focus is on a button and its dropdown is collapsed … moves focus to the next button"); the brief's "Down opens / enters a panel per APG" is read as entering an open one.
- Repositioning: each panel of the bar is now a **manual popover** in the top layer (the block writes `popover="manual"`, unless the author wrote one, and takes it back when the block leaves), anchored to its summary with `anchorPopup` (core/popup.js) and placed by **anchor() insets** and `@position-try` fallbacks: under the summary from its start edge, else from its end edge, else flush with the viewport's edge it ran past; width capped at `--block-nav-menu-panel-max-width` (new, 100vw). No resize listener: CSS keeps it under its summary through a resize or a reflow, and no ancestor's overflow clips it. Inside a modal dialog it is the dialog's descendant, so it stays usable (the existing dialog test passes). Not `position-area`: under rtl Firefox put a `span-left` area's box at the viewport's left edge (probed: x = 0 with the summary at 1111 to 1209; `justify-self` did not help), so both directions use insets, as the preview pattern does.
- A panel nested in a panel is still a box under its item, measured once when it opens (`fit`); a resize does not move it.
- Tests: new "arrow keys move between the items of a list…" and "a panel of the bar is a manual popover over an overflow that would clip it, moves with its summary on a resize, and gives the attribute back…"; the 380px test now wants at least one panel placed away from its summary's start edge by CSS (it counted the old script's `translate`); the "no arrows" assertion became "no tabindex written". Keymap: seven new rows.
- Mutations (three engines): the focus move removed (the arrow test and keymap red); the fallbacks removed (the 380px test red); the popover never shown (eleven tests red). New after the advisor's read: "a panel opened in a wide window stays inside the viewport and under its summary when the window narrows" (1200px to 380px while open, both directions); with the panels left in the page and measured at open, as before this layer, it is red in three engines (0 to 683 of 380).

## 8. Trigger panel

- Under a modal: the panel is now a **manual** popover (it was auto, and `showModal()` closes every auto popover that is not the dialog's ancestor). A modal dialog that opens while the panel is open, from the panel or not, leaves it open beneath, inert by the browser's rule: the dismissal's focus or press from the dialog is set aside (the layer comes off and is mounted again when the dialog closes). When the dialog closes, if focus is nowhere, on the panel or still in the dialog, it goes back to the panel's last focused element (a task after `close`, so the dialog's own return into the panel stands). Escape, which a manual popover does not get from the browser, is the block's own, heard on the document while the panel is open: not prevented, not while an auto popover inside is open (an open `ui-select` list still takes the first Escape), and not while an open modal dialog that does not hold the panel is open.
- RTL: the top and bottom middles now run to the left from the handle's right edge under `dir="rtl"`; the corners still run away from their side edge and the side middles beside the handle, since the places are the viewport's own, where a person put the trigger (the places are not mirrored: a pick). Under rtl every place is written with one `anchor()` inset per axis and caps from where the place puts the handle, and the ltr `position-area` rules are now `:dir(ltr)`: probed in three engines, Firefox put the panel at or past the viewport's left edge under rtl for every place with `position-area` (the corners too: an older fault, never measured before), and for two insets per axis; one inset per axis is right in all three.
- Escape is heard on the document while the panel is open (as the browser's light dismiss was), so a press on the panel's text that leaves focus on nothing and then Escape still closes it; not while an open modal dialog that does not hold the panel is open (its Escape). Test: "Escape closes it with focus on nothing, after a press on its text"; with the listener back on the block, red in three engines. The modal test also closes an `openDialog()` modal by a backdrop click (L-042) and wants the panel open with focus back on its control.
- Tests: "a modal dialog opened from inside leaves the panel open beneath; when the dialog closes focus is back inside the panel…" (replaces the test that wanted the panel closed and focus on the handle), "under rtl the top and bottom middles open to the left…" (eight places, both directions, three engines); the size test now wants a manual popover.
- Mutations (three engines): the panel made auto again (red: size tests and the modal test); the set-aside under a modal removed (red); the rtl rules removed (red: Chromium and WebKit on the middles, Firefox on every place); the block's Escape removed (red: the Escape, select and keymap tests).

## 9. Manifests, demo and site

- Every component, block and shell above changed its manifest, class and stylesheet together; the catalog, the demo's build, the jig's build and the site were rebuilt (`npm run build`). The demo already holds each element (the header's nav menu, the tree grid, the tabs, the calendar and date picker, the three bars and the spinner, `demo/shell.html`), so no element was added; the one sentence on the structures section that described the tree grid's keys now says a row takes focus (`demo/index.html`); the site's pages come from the manifests (the trigger stays `NOT_LIVE`).

## Screenshots read

Saved in `shots/` beside this file (git ignores it), each named by page, width and engine, at 14px unless named: the tree grid with a focused row; the calendar at 10, 14 and 22px; the bars (a valued one, an indeterminate one in ltr and one in rtl) and a spinner, paused at a quarter period, retaken after the bar became one tile; the demo's nav menu opened by Enter and Down at 1200 and 380px; the demo's "Avatars and progress" card and its tree grid with a row focused, at 380px; `demo/shell.html` at 1600px; each in Chromium, Firefox and WebKit.
Read: the three tree grids at 14px (the ring on the `core` row's edge, alike); the demo's tree grid at 380px in WebKit (the ring whole round the `kit` row, the table not scrolling); the calendar at 14px Firefox, 22px WebKit and 10px Chromium (October's and December's days in the faint role, today's border on the 25th, the 18th chosen); the bars in all three after the tile (even dashes, a dash and a gap a handle wide, in all three: Firefox's old slivers are gone) and the demo card in Firefox at 380px; the nav menu at 1200px Chromium and 380px Firefox (the panel under "More components", from its start edge, inside the viewport, its first link ringed); the shell in WebKit (unchanged: the landmark draws nothing).

## Picks, not confirmed

- Tabs: the moved selection is written into `value` (a returning tab does not take it back); `input` then `change`, no `beforechange`.
- Spinner and bar: 3s for the reduced-motion cycle; the busy cycle (1s) moved into `tokens/motion` and shared by both; the bar marches its dashes rather than sweeping a segment.
- Calendar: the faint role (not quiet) for other months' days; not selectable, no hover.
- Shell: the sidebar is complementary (not navigation), only where the shell is the page's frame, by the header's rule.
- Tree grid: the five listed under item 1.
- Nav menu: no roving tabindex; nested panels keep the measured placement.
- Trigger: the places are not mirrored, only the middles' run; focus returns to the panel's last focused element after a modal.
- Trigger, a line no test guards: the return of focus to the panel's last control in `#under` (after a modal closes with focus lost). With it deleted the tests stay green in three engines, since every engine's own dialog close already returns focus to the control focused before `showModal()`; it stands for a page that moves focus elsewhere first.

## Now false in docs/STATE.md

- "`ui-spinner` … holds still under reduced motion": it turns a turn per 3s there.
- "Guidance covers 169 tokens in 43 entries": two more motion tokens with guidance (`--motion-busy-duration`, `--motion-busy-reduced-duration`), so 171 in 45; the motion group has four constants.
- Known gaps, the site and the index block: "The trigger's panel places by physical sides; WebKit fires no `toggle` when `showModal()` hides an auto popover": the trigger's panel is a manual popover now, and under rtl its top and bottom middles run left.
- Not verified, RTL: "the trigger's panel … place by physical sides": as above. "the nav menu's panels at 380px" were driven; they are now placed by anchor insets.
- Known gaps, the blocks: "a nav panel stays where it opened on a window resize, untested": a panel of the bar now follows its summary by CSS, tested; a nested panel still stays.
- Known gaps, structures 2: "there is no Enter toggle on a parent's first cell": still none on the cell, but Enter on a parent **row** toggles.
- The register's picks (`docs/loops/picks-review/result.md`) for the eleven ids of this layer are built as described above.
- The catalog's `readBy` counts (129 tokens, 74 read) moved: the two motion tokens are new and read by the spinner and the bar, and `--color-faint` gained the calendar as a reader. L-021's count of keymap rows on the blocks grew by seven (the nav menu). "`npm run check:static` on this tree: 362 passes": 371 now.

## Found, for the records

- `kit/CLAUDE.md` (Popups) says a manual popup keeps `dismissable`'s Escape; the trigger's panel, manual now, takes Escape itself instead, since `dismissable`'s capture-phase Escape would close it before an auto list inside (a `ui-select`) got its first Escape.
- `scripts/CLAUDE.md` does not mention the reach lines' second pass under reduced motion.
- `--block-nav-menu-panel-max-width` is 100vw, which counts a classic scrollbar's width.
- Consumer-visible changes for the 0.34.0 list (D71): the tree grid's Left on a first cell, `ui-tabs` writing `value` after a moved selection, the trigger's panel `popover="manual"`, the nav menu's panels in the top layer, the spinner turning under reduced motion.
- Firefox misplaces `position-area` boxes, and boxes bound by two `anchor()` insets on one axis, under rtl (probed on the trigger and the nav menu); `core/popup.js` (out of scope) says rtl is not settled. One inset per axis was right in all three engines.

## Check

- `npm run build`: exit 0. `npm run check:static`: exit 0, 371 passes, 0 FAIL, 0 skip.
- `npm run check`, the last run on the tree as left (after every edit but this file), through the machine's gate lock: exit 0, "all checks passed", 6,940 passes (Chromium 2,190, Firefox 2,189, WebKit 2,189), 0 FAIL, 0 skip. Three `stale` lines, expected after a build: the site, the demo and the jig differ from what was published (set `published` to `f29f56378d3bc524`, `c343f29464f36e60` and `d943e1a2d61be2d5` after republishing).
- Two earlier full runs: the first red on two `beforechange` rows of the tree grid in Chromium (the old first-cell Left; fixed); the second green (6,940) before the late edits (the progress tile, the trigger's document Escape, the nav resize test, wording), which the last run covers.

## Not done

- Down on a closed nav menu summary does not open it: it moves to the next item, as the APG example's table says; the brief's "Down opens" was read as entering an open panel.
- The trigger's places are not mirrored under rtl, only the run of the top and bottom middles.
- `ui-grid`'s focus recovery for a focused tree grid row removed by a script, and the nested nav panels' resize, are left (`kit/components/grid/` was out of scope).
- The two new motion inputs (`--motion-busy-duration`, `--motion-busy-reduced-duration`) have no `docs/decisions.md` entry (out of scope); the orchestrator records them.
- Firefox's rtl misplacement of `position-area` boxes likely touches every kit popup that uses an area (`core/popup.js`'s way); only the trigger and the nav menu were moved off it, and no other popup was measured under rtl.
- No screen reader, touch or real Safari was used; the landmarks are read from ElementInternals, not from an accessibility tree.
- `git status` was run once, read-only, to list the changed files.
