# pickers-fix: result

Fixes a reviewer's findings on `ui-combobox` and `ui-toggle-group` (lane `pickers-fix`). Touched: the two component folders, `kit/test/combobox.test.js`, `kit/test/toggle-group.test.js`, `docs/loops/pickers/result.md` (last line) and this file.

## What changed

1. **Held Enter (blocking).** One Enter held on the active option chose it, then its repeat took `if (!open) return;` unprevented and the base committed and submitted. Now a choice by Enter sets `#held`; every Enter keydown while it is set is prevented and ignored; `keyup` of Enter or `blur` of the text part clears it. The dead `!event.repeat` guard is gone. Manifest: the held-Enter sentence says repeats are swallowed until release and the next press submits.
2. `toggle-group.manifest.ts`: `a11y.name` and the rule `needs-name` say a `ui-field` does not name a group.
3. `combobox.manifest.ts`: the right-to-left sentence now states what each engine does and that it is not supported.
4. **Multiple mode, hidden or absent buttons.** Did the preferred fix: a press (reason `press`) writes the kept values whose button is hidden or absent with the drawn result, so unhiding restores them. `setValue`, `setValues` and a property write still set the whole selection (stated in the manifest's single/multiple sentence). The event's `detail.value` is the drawn values only.
5. Tests for unguarded lines, added in the two test files (see the proofs).
6. `combobox.manifest.ts` behaviour: a click on a `ui-field`'s label focuses the box and opens the list. A test drives it (it passed without a code change).
7. `docs/loops/pickers/result.md`: the clause that the full check was not run is dropped; the flip clause too, since it is tested now.

## Proofs

Each line of the source named was mutated, `node scripts/check.mjs --only combobox,toggle-group` run, and the line put back (`scratchpad/mut-fix.py`). Every mutation below failed the named test in Chromium, Firefox and WebKit.

- Held guard removed (also the original probe `d.js`, 3 engines: one submit): "a held Enter chooses once ...". Keyup release removed: that test and the Enter test. Blur release removed: that test.
- `#off(option)` in `#choose`: "a click on a disabled option chooses nothing". Value half of `#matches`, and `.trim()` in `#query`: "the filter reads an option's value ...".
- The author's name kept (`#nameList` early return): "a name the author wrote on the list stays".
- `activate: () => {}` made to move the active option: "a pointer over a row moves nothing".
- `#reveal` replaced by `scrollIntoView()` and by `scrollIntoView({block:'center'})`: "each move scrolls the list by the least amount". It measures the row against the list's edges and the scroll step against one row; the page's scroll is asserted unchanged on a page that can scroll.
- Eight-row cap (`calc(7 * ...)`): "geometry at 10, 14 and 22px: the list is capped at eight rows" (8H + 2M from the formula at each size), and the reveal test.
- `position-try-fallbacks: flip-block` removed: "a box at the bottom of the viewport opens the list above it, one margin clear" (F = 14 only).
- `> [hidden]` rule: the part's display is never set by the combobox, so the first version of the test stayed green. The test now gives a child its own `display` inline; with the rule cut back to the host it fails.
- The `activeElement` clause of `#edited`: guards an edit that reaches an unfocused box (a drop, an autofill); the test sends an untrusted `input` to an unfocused box and expects the text and filter to follow with the list closed.
- Toggle group: the attribute reset (`value` attribute set again after a write), the `aria-label` fallback of a label (two buttons with no text and no value), and the press that keeps hidden values (item 4).

## Found, not changed

- The validator's `needs-name` rule (`scripts/validate.mjs`) still accepts a `ui-field` around a toggle group; the manifest sentence now says it does not name it. The fix is in `scripts/`, outside this lane.
- The flip test runs at F = 14 only.
- In multiple mode the event's `detail.value` and `values` list the drawn buttons only; the kept hidden values are in no event.
