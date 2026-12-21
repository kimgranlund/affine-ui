# L-309: the review of L-305's fixes (D142 in every language)

Asked: the standing "Yes, build fixes", for the review of L-305 (2026-12-10). L-305 is in 0.40.2, published.
Scope: `kit/components/date-picker/`, `kit/components/locale/`, `kit/test/date-picker.test.js`, `kit/test/locale.test.js`, `.claude/rules/typed-text-readers.md`.

Read first: the root `CLAUDE.md`, `kit/CLAUDE.md`, `.claude/rules/` (all four), D87, D130, D132 to D134, D140, D142 in `docs/decisions.md`, L-305's `brief.md` and `result.md`, and the review: `docs/STATE.md`, "The review of L-305". Its probes are in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-305-probes/` (read-only; copy what you reuse: `seps.mjs`, `dz.mjs`, `d142.mjs`, `nodesweep.mjs`).

## Do
1. **Blocking.** Under a 24-hour clock, a language's own 12-hour time with its day period reads whatever that language's 12-hour separator is: as ".", dz, nds ".", oc "h" (and any other the sweep finds), not only ":" or the 24-hour one. Today `readTime`'s first pattern is built from the clock's separator alone, so such text never reaches `readTime(text, clock.alt)`. The route of the review: lang="as", value 2026-12-08T21:30, hour-cycle locale to h23, the minute edited to 35 reads 21:35, valid, one `change`. Tests in Firefox and WebKit for as and oc at least (Playwright's Chromium lacks their data: say so in the test, and make the test throw once while building to see which engines reach its assertion). Re-run the review's `nodesweep.mjs` over 175 languages and three clocks: nothing reads that did not before but a time with one day-period word equal to its reading under that language's h12.
2. **The hour-cycle reread row:** "a change of dates or of hour-cycle reads typed text again" gets the row en, h12, "12/8/2026, 9:35" typed (bad input), then h23: valid, 2026-12-08T09:35. Red with the datetime clause replaced by `true`.
3. **Unheld:** the ISO pair's `dates === 'locale'` held by a test (a picker without the opt-in keeps no memory of a text equal to its value), red under its mutation; the two redundant clauses (`value !== ''` beside it, `before && after ||` in `readTime`): delete each if the review's reading holds, else hold it; the en-GB `erased` assertion red in Firefox too, or say why Firefox cannot reach it.
4. **Sentences:** `locale.manifest.ts` 16 and 72, `date-picker.js`'s header, `date-picker.manifest.ts` 157 and 159, in the review's words (after the fix, the "except" clause is not needed); L-305's `result.md` (five expectations in `locale.test.js`; the pick "9:35 with no AM/PM under h12 stays bad input" listed).
5. **The learning**, one line in `.claude/rules/typed-text-readers.md`, within its budget: when a reader hands text to a second format's reader, also hand it text the first pattern does not match, and sweep languages whose two formats differ in separator in Firefox and WebKit, because Playwright's Chromium lacks some languages' data.

Not in scope: a one-digit edit after a language change, which reads in the new language by the user's answer (D143), and Q44. Do not change that behaviour.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit, no git write. Mutate only in `node scripts/stack.mjs snapshot L-309` copies; remove them with `snapshot --remove <path>`. Scratch scripts: `l309-*`, every `cd` ending `|| exit 1`.
- Another builder (L-307, `scripts/check/kit.mjs`) and the orchestrator's L-308 (four entry files, `kit/manifest.ts`, briefs) work in this checkout: touch none of their files. Other checks run on this machine: tell runs apart by working directory.
- Test: `node scripts/stack.mjs test L-309 --only date-picker,locale`. Write `result.md` here: what changed, picks, each mutation and its red line per engine, what did not run.
