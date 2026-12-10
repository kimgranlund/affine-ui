# L-307: the check holds `snapshot --remove` and `--sweep`

Asked: L-291's item 5, left because its scope lacked this module; then "build L-308 and L-307 while we wait" (2026-12-10).
Scope: `scripts/check/kit.mjs` only (the stack fixtures' gate block, run in a throwaway repo with `STACK_ROOT`).

Read first: `scripts/stack.mjs` (its header, `copies()`, `sweep()`, the `snapshot` command since L-291), L-291's `result.md` in `docs/loops/stack/L-291-*`, and the existing stack fixtures in `scripts/check/kit.mjs`.

## Do
Fixtures, in the throwaway repo the other stack fixtures use, each a check line or a case of one:
1. `snapshot --remove` of a path that is not a snapshot copy (a plain folder; a path outside the temp folder; a copy of another repo) is refused, nothing removed.
2. `snapshot --remove` of a real copy removes it and its worktree record.
3. `snapshot --sweep` keeps an active stack layer's copy and removes a done one's (and an unknown id's); `--sweep --all` removes both.
4. `done` sweeps a done layer's copies at its end.
Each red under a mutation of `stack.mjs` in a `node scripts/stack.mjs snapshot L-307` copy (the path test loosened, the active-layer test dropped, `done`'s sweep dropped), named in `result.md` with its red line.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit, no git write by hand. Mutate only in snapshot copies; remove them at the end with `node scripts/stack.mjs snapshot --remove <path>`. Scratch scripts: `l307-*`, every `cd` ending `|| exit 1`.
- Your fixtures must use their own temp folder (pass it to stack.mjs as the snapshot folder if it takes one, else say how they avoid touching the system temp folder's real copies); never sweep real copies.
- Another session's reviewers may run checks on this machine; tell runs apart by working directory, not pgrep alone.
- Test: `node scripts/stack.mjs test L-307 --static`. Write `result.md` here.
