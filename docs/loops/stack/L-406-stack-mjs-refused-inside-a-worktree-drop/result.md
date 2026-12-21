# L-406: stack.mjs from a worktree, drop's unlanded work, STACK_PLATFORM

Status: done.

- **From a worktree:** stack.mjs refuses to run when its root is a linked git worktree (`--git-dir` differs from `--git-common-dir`), naming the main checkout. There the queue and digest are a stale copy and a commit would land on the worktree's branch.
- **drop (D201):** a worktree stack layer whose tree holds uncommitted paths (the `node_modules` link aside) or commits HEAD lacks is refused, with the paths or the count, until `--force`; the reason may now come before or after the flag.
- **STACK_PLATFORM (D203):** honoured only when `STACK_ROOT` names another directory than the script's own checkout (the fixtures' throwaway repos); set on a real checkout, stack.mjs refuses and names this machine's platform.
- Fixtures in `scripts/stack-worktree-fixtures.mjs` (four new routes; two older drops of trees with work now pass `--force`). Mutations, each red alone: the worktree guard off, the drop refusal off, the throwaway test always true.
