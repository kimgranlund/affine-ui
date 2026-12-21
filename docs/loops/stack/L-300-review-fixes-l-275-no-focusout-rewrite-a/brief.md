# L-300: the review of L-275's fixes

Asked: the user answered Q47 "Keep the old text" (D140), with the standing "Yes, build fixes".
Scope: `kit/components/date-picker/` and `kit/test/date-picker.test.js`.

Read first: `kit/core/CLAUDE.md` (all of it), `kit/CLAUDE.md`, D130, D132 to D134 and D140 in `docs/decisions.md`, the date picker's manifest, and the review's report in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/tasks/a662e2167166a5053.output` (its probes are in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-275/probes/`; reuse them).

## Do
1. **D140:** after a `lang` or clock (`hour-cycle`) change, the picker's own text is not rewritten into the new form when focus leaves; it stays until the person edits it, and reads as the value it was written for while it shows (D134). Remove the focusout rewrite's path for that case and the parked pair (`#pending`) with it. Every write of the part still replaces the pair (`kit/core/CLAUDE.md`). Text the person types in the new language reads in the new language (D134).
2. **Finding 1's routes** each become a test, red on the current source: en-US to en-GB, focus and blur, "12/8/2026" typed over gives 2026-08-12 with `change` (with and without a touch or second focus first); kk-Arab to de; the datetime clock route. Three engines where the engine can drive it.
3. **Finding 2:** the Undo test of text the picker did not write must reach its assertion (keep focus while typing, as the review's `unwritten.mjs` does; Chromium only, say so in the test), and `this.#typed === gone.text` must be red when dropped.
4. **Finding 5's unheld lines** (those still present after step 1): each red under its mutation, or deleted when dead.
5. **Sentences:** the test's line ~1339, `date-picker.js` ~326 (`#erased`'s drops), the manifest ~158 and `date-picker.js` ~21 so they state D140; the tests at ~1180, 1189, 1243 that pin the rewrite change to pin D140.
6. Make each early `return` in the Undo tests throw once and record which engines reach each assertion in `result.md`.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit, no git write. Mutate only in `node scripts/stack.mjs snapshot L-300` copies (leave them for the orchestrator). Test with `node scripts/stack.mjs test L-300 --only date-picker` (three engines; say if WebKit was skipped on a locked screen).
- Another builder (L-297: README, examples, scripts) works in the same checkout; do not touch its files.
- Write `result.md` here: what changed, picks, each mutation and the line it turned red, what did not run.
