# L-347: the notes of the review of L-281 to L-303 (one fix round)

Asked: the standing "Yes, build fixes", for the review recorded in `docs/loops/stack/L-281-*/result.md`, "## Review". Its probes are in the scratchpad's `review-older-probes/`.
Scope: `.claude/skills/build-loop/briefs.md`, `.claude/skills/review-cycle/SKILL.md`, `scripts/check/agents.mjs`, `scripts/check/examples.mjs`, `README.md`, `scripts/CLAUDE.md`.

Note 1 is Q69 and is not built: do not change `.claude/settings.json`.

## Do
1. **Note 2.** In `briefs.md`, the two lines that forbid opening the dotfiles name the settings rule that refuses them, in a few words. The sentence stays true.
2. **Notes 5 and 6.** Rewrite review-cycle's two sentences in the review's corrected words.
3. **Note 4.** A check line reads `.claude/settings.json`'s `permissions.deny` and fails when a rule that `.claude/agents/orchestrator.md`, the build-loop skill or `.claude/CLAUDE.md` states as refused is missing. The set is a list in the check, each entry with the file that states it. Add a fixture: drop one rule and the line goes red.
4. **Note 7.** The named-file line reads `yml` and `yaml` paths too. Show the review's mutation A red.
5. **Note 8.** A static line holds README.md's "on npm at X" equal to `package.json`'s version, and `package-lock.json`'s too. Show mutation H red.
6. **Note 9.** README's JSX example says to serve the folder, in the review's words. The README line still passes.
7. **Note 10.** `scripts/CLAUDE.md` line 4 says where the tag workflow's packages come from, in the review's words, within the 70-word budget.

## Proof
- `node scripts/stack.mjs test L-347 --static`.
- Each new line red under its mutation, in a snapshot copy.

## Rules
- Never open, read or grep the dotfiles the settings deny. A command whose text names them is refused anyway; do not write their name in a command.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-347` copies, and remove only your own.
- Kill only your own processes. Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-347/`. Every `cd` ends `|| exit 1`.
- Write `result.md` here.
