# L-392: stack.mjs gates a worktree whose builder staged a deletion (git add refused the deleted path)

Status: record.

Scope: `scripts/stack.mjs`.

The fix is ready as a patch: /private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/l392.patch (skip a path neither in the tree nor the index; the worktree fixtures held with it). L-378 was gated by unstaging its index instead.
