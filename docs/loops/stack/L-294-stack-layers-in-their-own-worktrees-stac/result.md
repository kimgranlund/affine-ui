# L-294: result

Status: record.

`node scripts/stack.mjs start <id> --worktree` makes `.claude/worktrees/stack-<id>` on the branch `stack/<id>` from HEAD (node_modules linked), prints the path and records it in the queue. The builder works there; `test <id>` runs in that tree itself. Without the flag a stack layer works as before.

`done <id>` of a worktree stack layer (alone; another id with it is refused):
1. names checked, then the main tree's uncommitted paths in the scope and in the stack layer's own folder (not its log or brief) refused, naming them;
2. the work is committed in the worktree as one commit (earlier commits of the branch squashed in; a path outside the scope refused);
3. rebased on HEAD; a conflict is refused with its files, the rebase aborted, the work left uncommitted;
4. build, static check and every `--only` name run in the worktree; a red gate leaves the work uncommitted there;
5. HEAD must not have moved and the main tree must still be clean in the scope, then `merge --ff-only` into HEAD;
6. the queue, log and digest are folded into that commit from the main tree (the amend `done` always makes), the worktree and branch removed.
A rerun after step 5 and before step 6 records the commit instead of committing twice.

Also: `status` shows the worktree; `drop` removes it and its branch; `snapshot <id>` prints the worktree; `snapshot --sweep` removes the tree of a stack layer not active (done, dropped, unknown) and keeps an active one's, `--all` too.

Reused from `loop.mjs`: the place (`.claude/worktrees/`, ignored by git), the node_modules link, the branch made with the tree, removing the link before the tree. Not reused: its lane branch and `loop/next` queue, which merge with a merge commit; here one linear commit lands on HEAD.

Proof: `scripts/stack-worktree-fixtures.mjs` (not under `scripts/check/`, whose modules are all sections), called from `scripts/check/kit.mjs` as one line, runs the routes in a throwaway repo. Each of these mutations of `stack.mjs` turned it red: the gate run in the root, no rebase, both dirty checks removed (each alone is covered by the fast-forward's own refusal, but the fixture holds its message, so each alone is red too), sweep removing an active tree, `test` using a copy, `drop` keeping the tree, no resume, mixed ids allowed, the branch kept, no rebase abort, no uncommit, the flag ignored, `status` without the path.

Words: `scripts/CLAUDE.md` (the stack.mjs line, kept to 70 words), `.claude/skills/build-loop/SKILL.md` and `.claude/agents/builder.md`, one line each.
