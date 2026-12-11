# L-339 result

The one fix round for the review of L-312 to L-314. Built in the main tree, checked in copies.

**Blocking 1.** `kit/core/bind.js` `setProperty` takes the review's trial: a read-back is remembered only when it is an object this write made (neither v nor what the property held before). `jsx.js` is unchanged: appending children before binding props would change what a prop sees at bind time for every component, and the cause is the memo taking `""` for a witness, so it is fixed there. Matrix (the review's `matrix.mjs`, 4,488 cells, head against base, copied to the scratchpad's `L-339/probes/`): in Chromium, Firefox and WebKit, the end values and props equal base in all 4,488 cells; write counts also equal in 4,395; loops 99 at base, 9 at head (the old popover, tooltip and hover card `open`, note 5). The `end` markup differs by `aria-hidden` on `ui-icon` only, which is a later layer than the review's base copy, not this fix.

**Note 2.** The loop began at a write by the page after mount (the effect writes the signal's value back). `ui-listbox`, `ui-checkbox-group` and `ui-toggle-group` stored a fresh frozen list on every write: each now keeps the stored list when its contents are equal (`#store`). `ui-select` wrapped the chosen option in a fresh `{ option, value }` on every write: it keeps the choice when the option and its value are the same.

**Note 3.** `bind.js`'s header says what a repeated `setProperty` does now. **Notes 6:** L-312's line 3, L-313's line 20, L-314's line 14 rewritten. **Learning:** one line in `.claude/rules/own-writes.md`.

**Note 7: not built, out of scope.** `scripts/validate.mjs` now refuses `-x` (exit 2, "unknown flag -x", the usage line; `-` alone is still stdin). Checked by hand. The fixture belongs beside the `--fragmant` one in `scripts/check/examples.mjs` (line 265), which is outside this layer's scope.

**Tests** (`kit/test/jsx.test.js`, `kit/test/templates.test.js`): three "holds its control" tests (listbox, checkbox-group, toggle-group: a page write of `""`, another value, and `form.reset()`), four "a value no child matches settles" tests (the three and select, after a page write), and one `setProperty` unit test.

**Mutations** (each in a copy, `node scripts/check.mjs --only jsx,templates` or `--only jsx`; WebKit is owed, see below):
| mutation | red |
|---|---|
| old `bind.js` (L-312's memo) | Chromium, Firefox: the unit test and the three "holds its control" tests |
| listbox `#store` always stores | Chromium, Firefox: its loop test |
| checkbox-group, the same | Chromium, Firefox: its loop test |
| toggle-group, the same | Chromium, Firefox: its loop test |
| select always wraps a fresh choice | Chromium, Firefox: its loop test |

**Check.** `node scripts/stack.mjs test L-339 --only templates,jsx,listbox,checkbox-group,toggle-group,select,upload,date-picker,pages`: 1,250 passes, green, WebKit owed to the batch. `--static`: 580 passes, green. In the copies WebKit printed `FAIL webkit: the screen is unlocked, so its test mouse lands where it is sent`, so no WebKit mutation red was observed; the WebKit matrix ran through Playwright (the above).
