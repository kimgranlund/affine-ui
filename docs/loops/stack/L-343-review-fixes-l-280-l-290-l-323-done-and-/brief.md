# L-343: the review of L-280, L-290 and L-323's fixes (one round)

Asked: the standing "Yes, build fixes", for the review of L-280, L-290 and L-323 (2026-12-11). The review is in `docs/loops/stack/L-280-*/result.md`, under "## Review". Its route scripts are in the scratchpad's `review-L-280-probes/`: copy them, do not edit them.
Scope: `scripts/stack.mjs`, `scripts/state-digest.mjs`, `scripts/check/agents.mjs`, `scripts/check/entry-files.mjs`, `scripts/check/records.mjs`, `scripts/check/kit.mjs`, and the record folders of L-290 and L-323.

Q67 is open: whether the digest should be built from committed sources, or kept out of git. Do not decide it. Build what holds under either answer.

## Do
1. **Blocking 1.** `done`, and `test`'s snapshot, treat `docs/STATE.digest.md` as the stack's own file, as they treat `docs/loops/stack`. The review's route (add A, add B, start A, done A, start B, done B) must exit 0 twice, from a clean tree. Correct the two sentences the review names.
2. **Blocking 2.** A commit that `stack.mjs` makes never holds a digest that disagrees with that commit's own `STATE.md` and queue.
   - Build the digest `stack.mjs` commits from `STATE.md` as committed in HEAD (`git show HEAD:docs/STATE.md`) and the queue it is committing.
   - Never commit an uncommitted edit to `STATE.md`: that is the orchestrator's.
   - The working-tree digest may differ; the check's digest line must say which sources it compares.
   - Drive the review's route7.
3. **Note 4.** The digest's Tracked part ends at the next heading, not at a numbered line. Fixture.
4. **Note 5.** A missing Tracked, register or version heading is a FAIL line naming it, never a throw. `stack.mjs add` checks before it writes the queue.
5. **Note 7.** An agent the check calls read-only must have a `tools:` line, and it may not name `Edit`, `Write` or `NotebookEdit`. Fixtures.
6. **Note 10.** The section fixture compares as sets, so a real fault in a later module is reported once.
7. **Note 11.** A section that is imported but commented out, or put under a false condition, fails the section line. Say how you detect it.
8. **Records:**
   - L-290's `result.md`, written from its commit;
   - its brief's file sentence;
   - L-323's `result.md`, with the count sentence in the review's words.

This is the one fix round. Note 8 is Q68 and is not built.

## Proof
- `node scripts/stack.mjs test L-343 --static`.
- The review's three route scripts, run in a snapshot copy.
- Each fixture red under its mutation.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand: in a snapshot copy, the route scripts may run git there. Mutate only in `node scripts/stack.mjs snapshot L-343` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Others work in the tree. Kill only your own processes, by PID.
- Scratch scripts go in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/L-343/`, never under `scripts/`. Every `cd` ends `|| exit 1`.
- Write `result.md` here.
