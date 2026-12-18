# L-498: Renumber on sync (D227): stack.mjs sync brings main into a branch and renumbers the branch's own stack layers, green records and D entries past main's

Status: record.

Asked, in these words: "yes, do it (building renumber on sync, D227)"

Scope: `scripts/stack.mjs`, `scripts/renumber.mjs`, `scripts/test/renumber.test.mjs`, `scripts/check/agents.mjs`, `scripts/CONTEXT.md`, `scripts/INDEX.md`, `.github/CONTEXT.md`, `docs/decisions.md`, `docs/STATE.md`.

## Plan (deep lane)

`node scripts/stack.mjs sync [<ref>]` (default `origin/main`, fetched first) on a `claude/…` branch with a clean tree and no active stack layer:

1. **Own and taken numbers.** Own: the stack layer ids in the branch's queue and not in main's, the `D<n>` rows of the branch's `docs/decisions.md` and not of main's, the `green-<n>` record subjects in `<ref>..HEAD`. Taken: main's queue `next` and `green`, its `D` rows, its record subjects. A kind whose own numbers are all past main's highest keeps them; otherwise its own numbers, in order, become main's highest + 1, + 2, … (`renumberMap`, pure).
2. **Rewrite the branch's own commits** (`<ref>..HEAD`, oldest first, merges kept) with plumbing, no checkout: each path that holds an own id is renamed (a stack layer's folder), each text file that differs from the merge base has its own ids replaced, the queue is mapped as JSON (ids, `after`, `green`, `next`, `green`, `commit` by the old-to-new hash map), each message is mapped, and a record is superseded (it keeps the hash it checked; its tree changed). Author and dates kept. The branch moves to the new tip; the old tip is printed (`git reset --hard <old>` undoes) a superseded record's local tag is deleted and `.green/green-<n>/` moves with its number.
3. **Merge `<ref>` in.** The queue is merged as JSON (main's layers, a base-era layer three ways, then the branch's own; `next`, `green` the highest; the counts the larger per line), `docs/decisions.md`'s conflicts that only add rows on both sides are joined main first, and the digest is written again. Any other conflict stops the merge with its files named; the renumbered branch is kept.
4. The branch then batches again (D227); the push needs `--force-with-lease` when commits were rewritten.

Tests: `scripts/test/renumber.test.mjs` (the pure functions, each fault planted) and a throwaway two-branch repo driving `stack.mjs sync` end to end; `check` runs it (agents section, beside the lane gate's).
