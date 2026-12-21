# L-419: The worktree route takes the digest as the stack's own file (found in L-418): done neither refuses a regenerated docs/STATE.digest.md in a worktree nor gates a stale one; it writes the digest from the rebased commit's sources and commits it with the layer

Status: record.

Asked, in these words: "Yes, fix it here"

Scope: `scripts/stack.mjs`, `scripts/stack-worktree-fixtures.mjs`.
