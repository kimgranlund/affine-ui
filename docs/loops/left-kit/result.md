# left-kit: the leftovers of 2026-12-21

Status: built, not gated. Engines: Chromium, Firefox, WebKit. Each test was proven red with `node scripts/check.mjs --only …` before its fix landed.

## Items

1. **The sheet's list gap: real, fixed.**
   - Measured in a frame at 16px: the gap between list items was 16px without the token files and 14px with them, in all three engines.
   - The token was the right one (`--control-row-gap`, `2F − 18`, with a 4px floor). Its fallback was wrong. It is now `0.875em`, the token's value at F = 16, in `kit/patterns/sheet/sheet.css` and the manifest's `default`, changed together.
   - Tests in `kit/test/pattern-sheet.test.js`:
     - "the items of a list in a body are one --control-row-gap apart" at 10, 14 and 22px, against a probe of the token. The token is not proportional to F, so no `em` fallback can match it away from 16, and these cases test with the tokens only.
     - "without the token files, at 16px, the items of a list … as far apart as with them". Red: `expected [14,14], got [16,16]`.
2. **`ui-select multiple`, a disabled twin of a chosen value: fixed.**
   - Cause: `isSelected` marked by value, and the selected option, the box text and where the list opens all read the first twin, disabled or not.
   - Fix: one resolver, `#standing`, returns the first enabled option with the value, else the first. All four readers use it.
   - An enabled option with a chosen value is still marked. A disabled one is marked only when no enabled option has its value.
   - Test: "ui-select multiple: a disabled twin of a chosen value is never marked; …". Red on HEAD's `select.js`: `expected [["x"],[false,false,true],"X2",["x"],true], got [["x"],[false,true,true],"X1",["x"],false]`.
   - Held by the test: both twins enabled are both marked, and a lone disabled option that the attribute names is marked.
   - The manifest's multiple sentence and the header comment of `select.js` were made true. They now say which options are marked and which one stands for a value.
3. **Splitter key rows: the rows were filed under the wrong sentence.**
   - Two rows were filed under the other axis's sentence: vertical Right, Down was under Left/Right, and horizontal Down, Down, Right was under Up/Down.
   - Each row is now filed under the sentence of its last press, the one that moves the handle. The site then drops the cross-axis press as a setup press.
   - The built site's rows read "Right / Left" and "Down / Up". Conformance still drives the same presses, so "the cross-axis key moves nothing" is still proven. `--only site` was not run.

## Picks, not confirmed
- With `multiple`, an attribute value whose first twin is disabled marks the enabled twin. Single select chooses the disabled one there.

## Found, not fixed (outside this lane)
- `ui-listbox` marks by value, so it has the same disabled-twin marking.
- `setValue` and `setValues` resolve a value to its first twin and leave it out when that twin is disabled, even when an enabled twin exists.

## Runs
- `npm run build`: exit 0. `npm run check:static`: exit 0, "all checks passed".
- `node scripts/check.mjs --only pattern-sheet,select,splitter`: exit 0, 0 FAIL, 0 skip, 135 passes in each engine. It printed `stale` lines for the published pages and the Runs board, which are for `/publish`.
