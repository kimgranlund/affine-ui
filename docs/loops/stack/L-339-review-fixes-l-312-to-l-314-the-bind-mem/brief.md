# L-339: the review of L-312 to L-314's fixes (one round)

Asked: the standing "Yes, build fixes", for the review of L-312 to L-314 (2026-12-11). The review is in `docs/loops/stack/L-312-*/result.md`, under "## Review". Its probes, including the trial `bind.trial.js`, are in the scratchpad's `review-L-312-probes/`: read and copy them, do not edit them.
Scope: `kit/core/bind.js`, `kit/core/jsx.js`, `kit/components/listbox/`, `kit/components/checkbox-group/`, `kit/components/toggle-group/`, `kit/components/select/`, `kit/test/templates.test.js`, `kit/test/jsx.test.js`, `scripts/validate.mjs`, `.claude/rules/own-writes.md`.

Read first:
- L-312's brief and result;
- `.claude/rules/own-writes.md`;
- the setters at `listbox.js` 112, `checkbox-group.js` 79 and `toggle-group.js` 80.

## Do
1. **Blocking 1.** A signal bound by kit JSX to `ui-listbox`, `ui-checkbox-group` or `ui-toggle-group` holds its control again after the control reads back `""` by other means: `form.reset()`, a person's click, a page write, or a `For` row added later.
   - Start from the review's trial: trust the read-back only when it is an object this write made. You may also make `jsx.js` append children before it binds props, if that is the true cause; say which you chose and why.
   - Each of the review's repros must give base's end state, in three engines where the screen allows.
2. **Note 2, the loops.** Base looped to the 100-round error on a value no child matches, on select, listbox, toggle group and checkbox group. Those loops must not come back.
   - For the three whose setter stores a fresh frozen list on every write, fix that at its cause in the component, for example by keeping the stored list when its contents are equal.
   - Find the select's cause.
   - Hold each with a test that is red on base.
3. **Note 3.** State in `bind.js`'s header what a repeated `setProperty` with the same value does now, in the review's terms.
4. **Note 7.** `affine-ui-validate` refuses a single-dash flag that is not a known one (`-x`), with exit 2 and its usage line. Add a fixture.
5. **The learning:** one line in `own-writes.md`: when a memory compares a property's read-back, drive the first write before the element has its children, then a reset.
6. **Sentences,** in the review's words: L-312's `result.md` line 3, L-313's line 20, L-314's line 14. These three `result.md` files are writable for this.

This is the one fix round. A later finding is recorded, not built tonight.

## Proof
- `node scripts/stack.mjs test L-339 --only templates,jsx,listbox,checkbox-group,toggle-group,select,upload,date-picker,pages`
- `node scripts/stack.mjs test L-339 --static`
- The review's matrix (`matrix.mjs`) run head against base: report the counts.
- Each mutation red on its own.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-339` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Others work in the tree. Kill only your own processes, by PID.
- Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-339/`, never under `scripts/`. Every `cd` ends `|| exit 1`. The screen may lock: WebKit is then owed.
- Write `result.md` here, with each mutation and its red per engine.
