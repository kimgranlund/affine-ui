# L-351: the review of L-324 to L-329, one fix round

Asked: the standing "Yes, build fixes". The review is in `docs/loops/stack/L-324-*/result.md`, "## Review". Its probes are in the scratchpad's `review-324-probes/` (`gone.sh` and others): copy them, do not edit them.
Scope:
- `scripts/stack.mjs`;
- `scripts/check/entry-files.mjs`, `scripts/check/agents.mjs`, `scripts/check/kit.mjs` (the stack fixtures), `scripts/check/tokens.mjs`;
- `kit/test/icon.test.js`, `kit/test/pattern-alert.test.js`;
- the record folders of L-324, L-326 and L-327.

## Do
1. **Finding 1, blocking.** `inUse()` treats a copy whose folder is gone as not in use. Neither `sweep()` nor `done` throws on it; the record is pruned. Add a fixture beside 3b in the stack's route fixture, run `gone.sh` red before and green after, and show `done` exiting 0 with such a copy present.
2. **Note 2.** `globRe` makes a trailing `**` reach every level. Add a fixture with a folder of subfolders only.
3. **Note 3.** `claudeMarkdown()` reads `.claude/rules/` recursively, as `entry-files.mjs` does. Change its fixture from "nothing deeper" to a rule in a subfolder.
4. **Note 4.** Icon tests for `href` (an `a` gaining and losing it) and `type` (an input's type changed to and from hidden), each red with its entry removed.
5. **Note 7.** An alert test for the actions row wrapping at a narrow width, red without `flex-wrap: wrap`.
6. **Notes 8 and 9.** The contrast line's floor follows the cell count, an accepted entry naming no cell is refused (fixture), and the label prints the counted number of pairs.
7. **Notes 10 and 11.** The two result.md sentences in the review's corrected words.

Note 6, the icon around a textarea or a summary, is recorded and not built.

## Proof
- `node scripts/stack.mjs test L-351 --only icon,pattern-alert` and `--static`.
- Each new test or fixture red under its mutation, in a snapshot copy.

## Rules
- Never open, read or grep the dotfiles the settings deny.
- No commit and no git write by hand. In a snapshot copy or a throwaway repo, the route scripts may run git. Remove only your own copies.
- L-350 builds in the same tree (kit/patterns/code, kit/core/copy.js, kit/test/suite.js, kit/patterns/registry.ts): touch none of those, and kill only your own processes.
- Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-351/`. Every `cd` ends `|| exit 1`. The screen may lock: WebKit is then owed.
- Write `result.md` here.
