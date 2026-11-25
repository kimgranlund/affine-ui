# L-040: combo box, one-time code, command palette and date picker: the picks the user changed

Status: record.

Built from the user's answers of 2026-11-24 on the picks review (D69; `docs/loops/picks-review/result.md`, rows `combobox-*`, `otp-*`, `command-*`, `date-picker-readonly`). Uncommitted in the main checkout; the orchestrator commits it.

## The contract, item by item (before, after)

| # | Item | Before | After |
|---|---|---|---|
| 1 | `ui-combobox` filter | an option is shown when its text or value **starts with** the text | shown when its text or value **contains** the text anywhere, ignoring case and the spaces around it ("rn" finds Bern) |
| 2 | typing | leaves no option active | makes the first shown **enabled** option active (none when the text is emptied); so typing then Enter chooses the first match |
| 3 | Enter, open list, none active | closes the list, then commits and submits as ui-input | only closes the list: the keydown is prevented (no commit, no submit) and its repeats are swallowed until keyup; on a closed list Enter is still ui-input's (commit, submit) |
| 4 | Escape, closed list | clears the text (reason input-change) | does nothing; the text stays and the key is not prevented, so a popover or dialog around takes it |
| 5 | readonly | opens, keys move, a choice only closes | never opens: no key, press, chevron or `open = true`; an open list closes when it becomes readonly |
| 6 | chevron | none | a created `span[data-part="chevron"]`, `role="button"`, `tabindex="-1"`, named as the element (`aria-labelledby` or `aria-label`, followed when renamed), `aria-expanded`, `aria-controls`; draws `CARET_UP_DOWN` (the select's glyph, `icon/marks.js`); a press opens (none active) or closes the list, focus stays in the text; one slot square, one margin from the end edge; three new properties `--combobox-chevron-size`, `-fg`, `-glyph-size` |
| 7 | `ui-otp` auto-advance | the caret already moved on one slot per character; a character typed before a filled slot was inserted (pushing the rest on) or refused when full | **overtype**: a character typed with the caret before a filled slot replaces it, and the caret moves on (the keydown selects that one character, so the browser's own insertion replaces it: undo, beforechange and input stay the base's). At the end a character is added until `length`. No auto-submit, no digit filter |
| 8 | direction | always left to right (`direction: ltr` on the element) | follows the page: right to left the first slot is the rightmost; the text part (laid out ltr, `unicode-bidi: bidi-override`) is mirrored with `transform: scaleX(-1)` and set from the right edge, so character i lies on slot i; Left and Right are mirrored in the script (`Selection.modify`), so Left moves on to the next slot |
| 9 | focus ring | around the slots and the caret's room past the last slot (padding on the element) | the element is exactly the slots (`inline-size`/`block-size: max-content`, `contain: paint`), the text part reaches past its end edge by the caret's room, which paint containment clips and keeps out of any parent's scrolling; the ring sits on the slots at offset 0, whole on four sides, also inside a `ui-field` whose column stretches its children; no sideways scroll |
| 10 | palette Enter | typing then Enter ran nothing (nothing active) | runs the first match (item 2 makes it active); with nothing typed, or nothing matching, Enter does nothing |
| 11 | palette Escape | the list first, then the dialog; typed text kept until the next open | with text: clears it and lists every command again, none active (the list reopens); with the text empty: closes the palette, list open or not. A held Escape clears once and closes nothing until released |
| 12 | readonly palette | still ran commands | runs nothing: the combobox keeps its list shut, and the block's `#refuses` also refuses when the combobox is readonly (a script's `option.click()` runs nothing) |
| 13 | palette height | the list `max-height` 8H + 2M capped by the room below; the dialog only the box | a set height: the dialog is `--block-command-height`, **9H + 3M + 2P** (P the surface padding: the box, the list's gap and the list's eight rows inside two surface paddings; 325px at 14px text, 411px at 16px); the list is `--block-command-list-height`, 8H + 2M, at that height whatever the filter leaves, scrolling inside; on a short viewport the dialog caps at the viewport less a top on each side and the list at the room under the box less a gap and the dialog's bottom. `--block-command-list-max-height` is renamed `--block-command-list-height`; `--block-command-border-width` is added |
| — | `ui-date-picker` readonly (row `date-picker-readonly`, "It does not open") | the calendar opened, disabled | never opens: no key, press or `open = true`; one open when the picker becomes readonly closes; Enter submits as a readonly input does |

Manifests changed with their sources: `combobox.manifest.ts` (summary, KEYS, keymap rows, readonly note, `children` chevron, events, `open` state reach, tokens `--icon-md` and `--slot`, three properties, behaviour), `otp.manifest.ts` (KEYS, three new rows, behaviour, ring note), `command.manifest.ts` (summary, keys, rows, properties, notes), `date-picker.manifest.ts` (readonly note and behaviour). The demo's palette sentence is updated.

## Where the user's word and the APG pull apart

- **Filter (1).** The APG's list-autocomplete example matches "the beginning of the name"; the pattern does not require it. The user's "Match anywhere" is followed.
- **First match active (2).** This is the APG pattern's "list autocomplete with automatic selection" ("the first suggestion is automatically highlighted as selected"). The pattern adds that the selected suggestion "becomes the value of the combobox when the combobox loses focus": not built (not asked), so leaving the box keeps the text as typed.
- **Enter (3).** The APG's list-autocomplete example agrees: with no option focused, "Enter: Closes the listbox if it is displayed." With item 2, typed free text that matches anything is replaced by the first match on Enter; to commit the text as typed, Escape first (then Enter commits and submits).
- **Escape (4).** The APG makes clearing on a closed list optional; "does nothing" is within it.
- **Chevron (6).** Built as the APG example's button (tabindex -1, `aria-label` equal to the combobox's label, `aria-expanded`, `aria-controls`; fetched from w3.org on 2026-11-25). It is a span with `role="button"`, not a native `<button>`, because the kit makes no native control but `ui-button`'s hidden submit.
- **Palette Escape (11).** The APG dialog pattern closes on Escape; the palette now spends the first Escape on the text. A palette is not an APG pattern.
- **Read-only (5, 12, date picker).** The APG does not cover a readonly combobox; an `aria-readonly` combobox that never opens is the user's word.

## Picks, not confirmed

- With the text emptied (Backspace to nothing), every option is shown and **none** is active.
- The chevron's glyph is the select's `CARET_UP_DOWN`; its name is copied from the element's (`aria-labelledby` or `aria-label`), as the APG's repeats the combobox's label. A readonly combobox still draws the chevron, which does nothing.
- OTP auto-advance means overtype, done at the keydown, so it needs a keydown with a real key: a keyboard that sends `keyCode` 229 (many phone keyboards, an IME) gets the browser's plain insertion, and a one-time code is often typed on a phone; a paste, a composition and a selection are the browser's. The caret after a full code lies in the clipped room past the last slot and is **not drawn**; the last slot shows the active border (seen in the screenshots).
- The OTP element no longer shrinks to a narrower container (it was `max-width: 100%`); it is as wide as its slots.
- The palette's set height, **9H + 3M + 2P** (the combobox's eight-row cap kept as the list's height), and its two names `--block-command-height` and `--block-command-list-height`, which a page must change together.
- The palette's Escape bypasses `defaultPrevented` only on its own text (where the combobox's list took the key first); an Escape another layer took on another control in the dialog is left alone. The held-Escape mark clears at a keyup anywhere in the document, as the held Enter's does.
- The palette clears the text by a property write, as `open()` empties it: no `input` or `change` fires. A held Escape clears once. A readonly palette's Escape closes it.
- A readonly date picker's calendar no longer opens, so the old disabled-calendar path (`put(cal, 'disabled', … !this.editable …)`, the readonly `mousedown` on a day) is now reached only when the picker turns readonly while closed.

## Tests and red proofs

Tests changed or added: `kit/test/combobox.test.js` (filter anywhere and first active; Enter with none active, typing then Enter; a held Enter with none active in a form; Escape on a closed list inside a popover and alone, not prevented; refused beforechange; readonly never opens, not even for a moment (no `toggle`); chevron geometry, role, name, tab order, open and close, disabled), `kit/test/beforechange/combobox.js` (the closed-list Escape row now changes nothing), `kit/test/otp.test.js` (geometry, overtype at 4 steps, readonly, right to left by an ancestor and by its own `dir` at 10, 14 and 22px with the keys, the ring tight at offset 0 in a `ui-field` in both directions, the full-code steadiness), `kit/test/date-picker.test.js` (readonly never opens), `kit/test/block-command.test.js` (first match by typing, Escape rule, held Escape, nested modal, readonly palette, the set height at 10, 14 and 22px with every command, two and none), `kit/test/cases.js` (`READONLY_SHUT`: the reach line no longer claims an `open` case for a readonly combobox or date picker). Keymap rows: combobox +4 (mid-word "Rn", disabled first match, typing then Enter, Enter with none active), −1 (closed Escape: its expect held before the keys); OTP +3 (overtype twice, right-to-left Left); palette Escape rows rewritten, + typing then Enter.

Each mutation below was applied alone, `node scripts/check.mjs --only <item>` run in Chromium, Firefox and WebKit, then restored (`static` lines that only say a generated page is behind are left out):

| Mutation | Red in all three engines |
|---|---|
| M1 filter back to `startsWith` | typing test, Enter test, keymap |
| M2 typing leaves none active | typing test, Enter test, keymap |
| M3 Enter with none active closes and lets the submit through | Enter test, held-Enter-with-none test |
| M4 Escape on a closed list clears again | Escape test, refused-beforechange test |
| M5c readonly leaves an open list open (the closing effect) | readonly test |
| M6 chevron press does not close | chevron test |
| M6b chevron unnamed | chevron test, conformance "roles are named and owned" |
| M7 no overtype | active-slot test, auto-advance test, keymap |
| M8 right-to-left keys not mirrored | direction test, keymap |
| M9 right-to-left text not mirrored | direction test |
| M10 the caret's room back as padding (old ring) | geometry, full-code, direction and ring tests |
| M16 box stretched by its field (no max-content) | ring test |
| M17 no paint containment | full-code test (the clip, and an overflow:auto parent that would scroll) |
| M11 palette Escape back to list-then-dialog | Escape, held Escape, nested modal and readonly-palette tests (Chromium also one keymap row) |
| M12 block does not refuse readonly | readonly-palette test |
| M13 no set height on the dialog | set-height test, both reach lines |
| M14 held Escape not held | held-Escape test |
| M18 the palette hears any prevented Escape in its dialog | the another-layer Escape test |
| M19 the list back to a max-height (no set height) | set-height test, the older fit-under-the-box test, both reach lines |
| M2p typing leaves none active, run against the palette | first-match, Escape and twin tests, keymap (Chromium one more) |
| M4b the closed-list clear, run against the shared beforechange rows | the combobox beforechange row |
| M15b date picker keeps an open calendar when readonly | date picker readonly test |

Green with the mutation, and why: **M5** (`#openAt` back to `isDisabled`), **M5b** (the `open` setter), and **M15** (the date picker's `#show`) each leave the closing effect in place, which shuts the list or calendar before anything is drawn (no `toggle` fires): the effect is the guard the tests hold, the early returns are redundant with it. The combobox keydown's own readonly return was redundant too and is removed.

## What is left

- The first full check was red on one line in three engines: the site's "from 1280px up no specimen is wider than the whole line" counted the OTP's clipped caret room (6, 17 and 38px at 10, 14 and 22px) as content an `overflow: clip` element hides. The clip is now `contain: paint`, which clips the same and is not `overflow`, so that rule (`scripts/site-check.mjs`, which reads `overflow`) no longer sees it. The rule's reading is right for a tab list and blind to paint containment: a component that hid real content by `contain: paint` would pass it. Not changed: `scripts/site-check.mjs` is outside this layer's scope.

- The reach line's `focus-visible` and the keymap disabled rerun see the OTP as before; nothing drives a real touch, pen, IME composition or paste into an overtyped slot.
- Right to left, the OTP text is a mirrored left-to-right line: an IME's candidate window and a screen reader's caret announce the logical order; not read or listened to. Home and End move the caret logically (and on macOS WebKit and Firefox, Home and End do not move a caret at all, so the tests use the arrows).
- WebKit places the mirrored text part on its 1/64px grid: its right edge is within half a pixel of the element's (0.33px measured at 14px), and a character's centre within a pixel of its slot's.
- The palette on a viewport shorter than its set height: measured only through the set-height test's cap and the older 600px-tall frames; nothing measured below that.
- `docs/STATE.md` sentences this makes false (the orchestrator's to change): under "The blocks", "block-command's filter is the combobox's prefix match, so a later word of a command does not find it" and "Enter with no active command runs nothing, since the combobox has no public way to set the active option"; under "Dates", "its caret room lies inside the host's box since demo-fix, so its focus ring runs past the last slot (17px at 14px text)"; the date picker's "has no trigger button" stays.

## Screenshots

In `shots/` (git-ignored), from the demo page served from this tree, at 1280 and 400px in Chromium, Firefox and WebKit: `combobox-ur-*` (the assignee box open, "ur" typed, Alan Turing active by a match inside the word, the chevron at the end), `otp-{ltr,rtl}-{partial,full}-*` (focused; right to left the code fills from the right, the ring hugs the six slots in both), `command-all-*`, `command-two-*` and `command-cleared-*` (the palette at 325px with 16 commands, 10 of them injected by the screenshot script into the demo's six, with "scheme" giving two, and after one Escape cleared the text; the same height each time), `command-none-*` ("zzz": the list shut and the dialog still 325px, a blank band under the box), and `site-{components-combobox,components-otp,blocks-command}-*` (the specimens on the site's sheets). Read: `combobox-ur` 1280 Chromium and Firefox, 400 WebKit; `otp-ltr-partial` 1280 Chromium and WebKit, `otp-ltr-full` 400 WebKit and 1280 Firefox, `otp-rtl-partial` 1280 Chromium and WebKit, `otp-rtl-full` 1280 Firefox and 400 Chromium; `command-all` 1280 Chromium and 400 Firefox, `command-two` 1280 Chromium and 400 WebKit, `command-cleared` 1280 Firefox, `command-none` 400 Chromium; `site-components-combobox` 1280 Chromium and 400 WebKit, `site-components-otp` 1280 Firefox, `site-blocks-command` 1280 WebKit. The others were not opened. Seen: the chevron at 10px is small (a 12px slot) but drawn; the first OTP shots showed the ring around the whole field width, which led to the max-content fix; the no-match palette is a large empty panel.

## Checks

`npm run build` 0; `npm run check:static` 0, 368 passes, no FAIL or skip, two `stale` (the site and the demo, behind what was published). `npm run check`, first run: exit 1, 6,817 passes, three FAIL lines, `FAIL  chromium|firefox|webkit: from 1280px up no specimen is wider than the whole line (...)`, each "8 too wide for a line of the sheet, first: /components/otp at 1280px: 10px (6px more than it shows) | ...". Second run, after the clip became paint containment: exit 0, 6,820 passes (Chromium 2,151, Firefox 2,150, WebKit 2,150), no FAIL, no skip, the same two `stale` lines. Then the palette's Escape bypass was narrowed to its text (a review before the report), with a test; the third run is below.

Third run, on the final tree: `npm run build` 0, `npm run check:static` 0 (368 passes, the two `stale` lines), `npm run check` exit 0, 6,823 passes (Chromium 2,152, Firefox 2,151, WebKit 2,151), no FAIL, no skip, the same two `stale` lines (the site and the demo, to republish).
