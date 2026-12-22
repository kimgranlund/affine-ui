# gap-controls: result

Lane `loop/gap-controls`, from `loop/next` at aebdccc7. Runs were narrow (`node scripts/check.mjs --only …`), one at a time; their logs were in the session's scratchpad, so the red lines are quoted here.

## 1. Known gaps

### The textarea's two Tab stops in Firefox: done

- **Test:** `kit/test/textarea.test.js`, "one Tab stop, also when it overflows": a field, a `ui-textarea` of 30 lines (`height: 80px`, `max-height: 80px`, and uncapped), a field; Tab twice, Shift+Tab twice. The fixture uses `<input>`s, since WebKit's Tab passes buttons by.
- **Red** (before the fix): `firefox: height: 80px: … expected ["text","b2","text","b1"], got ["a","text","a","b1"]` (the element itself was a stop). Chromium passed.
- **Fix:** `kit/components/textarea/textarea.js`: the element takes `tabindex="-1"` when the author gave none (the carousel's slides part does the same), which takes Firefox's scroll-container stop out of the order; focus that lands on the element itself goes on to the text (`focus()`, caret at the end). Green in three engines, with the press test ("a press anywhere in the box…") still green.
- **A try refused:** moving the scroll to the text part (the element `overflow: hidden`) fixed the Tab stops but broke WebKit's resize corner: `webkit: the resize corner still drags the box taller, where a native textarea's does: expected true, got false` (the part's scroller takes the press at the corner).
- **A pick:** an element with `tabindex="-1"` is focusable by script and by a press on its own box (its scrollbar); the focus handler hands that on to the text.

### The join 1px wider: not done

A join whose earlier child has a definite border-box width (the demo's `ui-input style="width:14em"`) keeps that width when it drops its end border, so the row is the sum of the widths, 1px more than with auto widths. L-006 recorded this as its pick 2 and weighed the ways out: a negative margin (refused by D42), dropping the later child's start border instead (the joint then paints the earlier child's state, losing a focused, pressed or primary later child's), overlapping grid tracks (per-child track sizes). CSS cannot tell a definite width from an auto one, and a negative inset or a transform leaves the join's box as wide. No fix that keeps D42 and the joint's state was found, so nothing was changed. **A question for the user:** keep pick 2 (a set width is the child's whole width, joint included), or trade one of the above.

### An icon-only button 10px wider before it is defined: already done

Fixed before this lane (a6f4d448, "Before the script, a button has its box"): `button.css` lines 155 to 160 stand in for an only-child icon, and `kit/test/preupgrade/button.js` holds the icon-only cases (`An icon button, named by aria-labelledby`, and small) with no `MOVES` entry. The line that holds them: see "Runs" below.

## 2. `ui-otp` read an ancestor's `--pn` before its script (audit, PR 58): done

- **Test:** three `EXTRA` cases in `kit/test/preupgrade/otp.js`: under an ancestor writing `--pn: 0.5`, the same zoomed 1.5, and in a container narrower than six slots (PR 58's narrow box before the script).
- **Red** (before the fix, three engines alike): `"Under an ancestor that writes --pn" block: ui-otp 38.1,0,65,30 to 38.1,0,205,30 after otp (14px ltr)`; zoomed, `97.5` to `307.5`.
- **Fix:** `kit/components/otp/otp.css`: `ui-otp:not(:defined) { inline-size: calc(6 * (cell + gap) - gap) }`, six slots' width written out, so nothing reads `--pn` until the script writes the element's own; `ui-otp[length]:not(:defined)` keeps `max-content`. Two tries refused on the way: `ui-otp { --pn: calc(1 / 6) }` (the token-block line: a styling rule may not declare a channel there) and `max-content` for every undefined code (the hug case at 22px then moved, 437 to 398.9: a size container shrinks in a flex row, a max-content box does not).

## 3. `field add … class=` replaced the pattern's class (audit, PR 54): done

- **Test:** `compose/test/session.test.mjs`, "an author's class joins the pattern's": `class="wide"` on a password gives `class="password wide"` and prints `<input class="password wide"`; `class="password"` stays once; a kind with no pattern keeps the class as given.
- **Red:** `actual: 'wide', expected: 'password wide'`. **Green:** `node --test compose/test/`, 84 pass.
- **Fix:** `compose/commands.js`, `field add`: the given class is split and joined after the pattern's, without repeats; the class stays the first attribute.

## 4. The slider's direction (audit, PR 55): proven, done

- **Proof** (`kit/test/slider.test.js`, "the direction is the dir attribute's alone"): under a style's `direction: rtl` and no `dir`, red in three engines before the fix: `style="direction: rtl", thumb: the handle is a quarter in from the left: expected 41, got 123`. The track did not mirror (`:dir(ltr)`), while the handle (`inset-inline-start`), the press and Left and Right (`getComputedStyle(this).direction` in `slider.js`) did.
- **Fix, a pick:** one rule, `:dir()` (the `dir` attribute on it or an ancestor, never a style's direction), as `ui-join` already decides: the handles are set by `left`, and by `right` under `ui-slider:dir(rtl)`; `rtl()` in `slider.js` is `this.matches(':dir(rtl)')`. The vertical rules still set all four insets. The test also holds `dir="rtl"` under a style's `direction: ltr`: everything mirrored.
- **Manifest corrected:** `slider.manifest.ts`'s behaviour sentence and the `slider.js` header said "the computed direction"; both now say `:dir()`.

## 5. Two clauses that could not fail (audit)

### `kit/test/live.test.js`, "a stopped message is not written again": done

`stop()` empties the region, so its text cannot tell an ended wait from a running one. The clause now also asserts the region stays in body when the dialog opens: a wait still running moves it into the dialog. **Mutation:** `unfollow();` deleted from `stop()` in `kit/core/live.js` (reverted after): see "Runs".

### The toast line's `toasts.out === ''` in `scripts/check/browser.mjs`: done

It read `#overlay-out` right after emptying it. Now: an observer records each write while the toasts are dismissed, and the line requires one "The toast ended by: dismiss" per toast (each toast ends once, so none is left to a timer); a second observer from then on, read by a new line after the material and theme walks, requires that nothing wrote `#overlay-out` during them.

### The toast line, a finding on the way

Counting one write per observer callback undercounted: the two toasts end in one task and are delivered in one callback (`2 toasts, #overlay-out written 1 times`, unmutated, three engines). The line counts the text of each record.

## Runs (narrow, one at a time)

- `--only otp`, before the fix: the three `ui-otp` pre-script lines FAIL as quoted in 2.
- `--only slider,textarea,live,otp`, tests before the fixes: slider red in three engines, textarea red in Firefox (WebKit red on a fixture of buttons, which its Tab passes by; changed to fields), live green (the new clause holds on the real code).
- Same, with `unfollow();` deleted from `stop()` in `kit/core/live.js`: `announce: … a stopped message is not written again: its wait for a modal ended, so the region stays where it was: expected ["",true], got ["",false]` in three engines; reverted (`git checkout kit/core/live.js`). Slider, Tab stops and the otp pre-script lines green; WebKit's resize corner red (the refused textarea fix above).
- `--only textarea,button,join,pages`, with the toast line mutated to dismiss only the first toast: `section.toasts is still open; 2 toasts, #overlay-out written 1 times` in three engines. Textarea (Tab stops and presses), `<ui-button>`, `<ui-textarea>` and `<ui-join>` pre-script lines green in three engines: the icon-only button holds its box.
- `--only pages`, with a write of "The toast ended by: timeout" 50 ms after the toast line: `no toast ends during the demo's material and theme walks … FAIL: #overlay-out was written 1 times` in three engines (and the material walk saw the box move). Restored.
- `--only pages`, final `browser.mjs`: the toast lines pass in three engines.
- `node --test compose/test/`: 84 pass.

## For the orchestrator to fold in (shared files this lane does not write)

- `docs/STATE.md` "Known gaps": strike "Firefox only: a `ui-textarea` that overflows … takes two Tab stops" (this lane). The "After L-006" and L-012 lines name the join's 1px (still open, the question above) and the undefined icon-only button's 10px (done before this lane, a6f4d448).
- `kit/components/text-field/text-field.css` line 5 is still true (the element scrolls, not the part); nothing there changed.
- Seen, not fixed (not among the items; `ui-progress` is not this lane's): an undefined `ui-slider` and a `ui-progress` also read `--pn` from an ancestor until their scripts write their own (their fallbacks are `var(--pn, 0.5)` and `var(--pn, 0)`), so one inside a `ui-splitter` pane draws its handle or fill at the splitter's share before its script.

## The closing runs (2026-12-22, the machine at a load of 65 to 69)

- `npm run build`: exit 0.
- `npm run check:static`: "all checks passed".
- `node scripts/touched.mjs loop/next`: the full check (no name covers `compose/commands.js`, `compose/test/session.test.mjs`, `scripts/check/browser.mjs`); exit 1, 11,240 passes, five FAIL lines, none in this lane's files: `chromium: ui-listbox: typeahead … a letter then Space toggles nothing`; `webkit: ui-listbox: single mode` and `multiple mode, the first real click into an unfocused, scrolled listbox` ("the list did not scroll"); `firefox` and `webkit: kit suite timed out: the checks after the suite took more than 60s`. Every line of this lane passed in it.
- `--only listbox` again: the listbox lines pass in three engines; one harness fixture line failed under the load (`firefox: a hover that reaches the page after its driver returned is waited for … within 1000ms`). Contention, not a regression; the gate's run is the orchestrator's.

## The user's picks (2026-12-21)
- Slider under rtl: follow the `dir` attribute, as `ui-join` does ("Follow dir").
- Join's 1px: leave it, and record it as a known, accepted gap ("Leave the 1px"); D42 and the joint's focus colour stay.
