# L-312 result

Fix in `kit/core/bind.js` (`setProperty`), not in `ui-upload`. The cause is the read-back compare: a setter that stores a copy never reads back equal to what was written. `setProperty` now remembers, per element and name, the value it wrote and what the property read right after; it skipped a write when the property equals v, or when v is the value it wrote last and the property still reads that read-back. (L-339 narrowed this: the read-back is kept only when it is an object this write made, neither v nor what the property held before; a read-back of `""` had lost a JSX-bound `ui-listbox`, `ui-checkbox-group` or `ui-toggle-group` its control after a reset.) A change by other means (a pick) changes the read-back, so the same list is written again. Chosen over keeping identity in `ui-upload`: a plain array or a FileList can never equal a frozen copy, so identity alone could not fix them; no component changed in L-312, but the memo did change what a bound `ui-select`, `ui-listbox`, `ui-toggle-group` and `ui-checkbox-group` do: it stopped the 100-round loop on a value no child matches, which L-339 now stops in the components.

Found: the binding's effect reads the property, so it tracks it: after a pick the signal's list is written back (controlled, as before this layer). The brief's "a pick, then the same list again" is therefore tested as: the binding puts the list back after a pick (3 writes, no error), and `setProperty` on a bare element writes the same list again after a pick and nothing while the element holds what the write left.

Tests (`kit/test/upload.test.js`, appended): array, frozen array, FileList through `prop:value` (writes counted at the prototype's setter, uncaught errors caught), and the pick test. Passing: `node scripts/stack.mjs test L-312 --only upload,jsx,templates`, 716 passes, three engines.
Red proof (copy): old `setProperty` (Object.is only): the four new tests red in Chromium, Firefox, WebKit ("101 writes, effects were still writing after 100 rounds"); mutation "skip when v is the last written, ignoring the read-back": the pick test red in all three.
Not run: the full check. Picks, not confirmed: the memory is a WeakMap in `bind.js`.

## Review

The review of L-312 to L-314 (2026-12-11, at green-127): **L-312 fail** (one blocking finding), **L-313 pass with notes**, **L-314 pass** with one sentence note.

**Blocking, L-312:**
1. **A JSX-bound signal loses its control after a read-back of `""`.** `jsx.js` binds props before it appends children, so the first write to a control whose value comes from its children reads back `""`. `bind.js` 55-62 stores that as the read-back, and when the control later reads `""` by other means (`form.reset()`, a person unchecking or unpressing, a `For` row added later), the memo takes it for its own write and skips.
   - **Affected:** `ui-listbox`, `ui-checkbox-group` and `ui-toggle-group` bound by kit JSX, in three engines and in the 0.41.0 tarball.
   - **Unaffected:** `ui-select`, `ui-radio-group`, `ui-tabs`, `ui-input` and `ui-combobox`, and the `html.js` case run.
   - **A trial:** trusting only an object this write made restores base in all 4,488 matrix cells and brings back note 2's loops.

**Notes:**
2. **The base loops:** at base, a value no child matches loops to the 100-round error on `ui-select`, `ui-listbox`, `ui-toggle-group` and `ui-checkbox-group`; the memo removed that. The fix must say whether those loops may come back.
3. **A repeated `setProperty`** with the same value after the element's context changed no longer writes: 29 of 1,496 direct-call cells differ.
4. **Held alive:** the memo keeps the last written value and its read-back alive while the element lives.
5. **Old:** a signal-bound `open` on the popover, tooltip and hover card loops when the element is re-appended.
6. **Sentences:** L-312's `result.md` line 3 (in the review's words), L-313's line 20 (the guard is held by the fixture "an import map entry that is not a string"), and L-314's line 14 (both lines were changed, to the same words).
7. **L-313:** a single-dash flag without a word (`-x`) is taken as a document by `affine-ui-validate`. Three README edits stay green.

**Learning,** for `own-writes.md`: when a memory compares a property's read-back, drive the first write before the element has its children, then a reset.

The probes are in the scratchpad's `review-L-312-probes/`. The fix is L-339, one round.
