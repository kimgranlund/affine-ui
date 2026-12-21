# L-326: the tooling review's fixes

Asked: the standing "Yes, build fixes", for the review of L-288, L-291, L-292, L-296, L-307 and L-308 (2026-12-11). That review is in `docs/loops/stack/L-292-*/result.md`, under "## Review".
Scope: `scripts/probes/`, `scripts/stack.mjs`, `scripts/check/entry-files.mjs`, `scripts/check/kit.mjs`, `.claude/rules/`, `.claude/agents/builder.md`, `.claude/skills/build-loop/briefs.md`, `.claude/CLAUDE.md`, `kit/CLAUDE.md`.

## Do
1. **Blocking: the reader probe.** `scripts/probes/date-picker-reader.mjs` (~97): the datetime generator also emits the language's 12-hour separator (`c.alt.sep`), as the time generator at ~55 does. The probe then prints how many texts reach each reader path.
   - At c09366cc against its parent it must report the datetime texts L-309 changed, which today it misses.
   - Correct L-292's `result.md` sentence, which is in your scope's spirit: the review gives the corrected words.
2. **The route probe** (`scripts/probes/date-picker-routes.mjs` ~196): a THREW row is counted and printed, even when both trees throw alike.
3. **`stack.mjs`:**
   - `batch` sweeps after its report lines, inside a try that prints what it could not remove;
   - `sweep()` spares a done layer's copy that is in use (a copy younger than its layer's `done`, or one a running process holds; say which test you use);
   - an unknown flag is refused.

   Fixtures in `scripts/check/kit.mjs` beside L-307's, each red on its mutation. Also hold the two directions the review found unheld: `done` sweeping other active layers' copies, and `batch`'s sweep deleted.
4. **The rules' `paths:` check** (`scripts/check/entry-files.mjs` ~17-30):
   - a glob must match at least one file in the repo;
   - rule files in subfolders of `.claude/rules/` are read, or refused, as Claude Code loads them; read its docs if you are unsure, and say which you chose.

   Add fixtures for both.
5. **`typed-text-readers.md`** also loads for `scripts/probes/**`.
6. **The L-315 review's learning,** as one line in the rule whose `paths:` cover `kit/components/**/*.css`: "when a state rule gains a property a block strips on that component (`background: none`), drive that state inside every block and pattern that restyles it, because the state rule's two pseudo-classes outrank the block's selector". It is within the budget.
7. **Sentences,** in the review's words:
   - `kit/CLAUDE.md` 6: which folders load a rule;
   - `.claude/CLAUDE.md`: "A subagent gets the same entry files and loads folder files and rules as it reads, not the conversation";
   - `builder.md` 36 and 39;
   - `briefs.md` 32: run `node scripts/stack.mjs test <id> --static`, then `test <id> --only a,b`.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-326` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Others work in the tree. Kill only your own processes, by PID.
- Scratch scripts go in the session scratchpad (`/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/l326/`), never under `scripts/`. Every `cd` ends `|| exit 1`.
- Test: `node scripts/stack.mjs test L-326 --static`, plus one run of the reader probe at c09366cc against its parent. Write `result.md` here.
