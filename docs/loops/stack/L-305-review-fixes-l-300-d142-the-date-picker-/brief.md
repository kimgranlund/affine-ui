# L-305: the review of L-300's fixes (D142)

Asked: the user answered "Keep text, read both clocks" (D142), with the standing "Yes, build fixes".
Scope: `kit/components/date-picker/`, `kit/components/locale/`, `kit/test/date-picker.test.js`, `kit/test/locale.test.js`.

Read first: `kit/core/CLAUDE.md` (all), `kit/CLAUDE.md`, D87, D130, D132 to D134, D140 and D142 in `docs/decisions.md`, the date picker's and the locale's manifests, and the review's report: `docs/STATE.md`, "The review of L-300". Its probes are in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-300-probes/` (read-only; copy what you reuse, especially `clock.mjs` and `focused.mjs`).

## Do
1. **D142:** a change of `hour-cycle` keeps the picker's own text (as now). The picker reads a 12-hour time with its AM or PM under a 24-hour clock, and a 24-hour time ("21:30") under a 12-hour clock, in time and datetime modes, in the languages the reader already serves. So: en, value 2026-12-08T21:30, unfocused `hour-cycle` h12 to h23, the text stays "12/8/2026, 9:30 PM"; one minute digit edited gives 2026-12-08T21:35, valid, one `change`. The same focused, then blur. A 24-hour time with no hour above 12 and no AM/PM under a 12-hour clock: read it as the reader reads it today (state what that is in `result.md`); do not guess a meaning.
2. Tests red on the current source: the review's two routes (unfocused and focused), in date and datetime where they apply, in three engines; a route in a language whose 12-hour marker is not "AM"/"PM" (ko or ar, if `Intl` gives one); a 24-hour time typed under h12.
3. **The en-GB route** (the review's finding 4): the test at ~1189 ends on a comment; give it its assertion. State which of "typed over" and "erased then typed" reads in the new language, as D134 and D132 imply, and test both.
4. **ISO-form languages** (sv, fr-CA, lt, en-CA; finding 3): after a language change their text is still rewritten at focusout. Either keep it (as D140 says for every language) or state the exception in the manifest; choose keeping it if a small change in the step's files does it, and say which in `result.md`.
5. **Sentences:** `date-picker.js` ~690; the picker's manifest ~158 and ~159; `locale.manifest.ts` ~16, ~72, ~74; each true after this layer.
6. The review's unmutated clauses at `date-picker.js` ~384 (`own.value === value`, `own.text !== ''`): red under mutation, or deleted when dead.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit, no git write. Mutate only in `node scripts/stack.mjs snapshot L-305` copies; leave them for the orchestrator. Scratch scripts: name them `l305-*`, and every `cd` ends with `|| exit 1`.
- Another builder (L-293) is splitting `scripts/check.mjs` in the same checkout: do not touch `scripts/`. Test with `node scripts/stack.mjs test L-305 --only date-picker,locale` (three engines; say if WebKit was skipped).
- Write `result.md` here: what changed, picks, each mutation and the line it turned red, what did not run.
