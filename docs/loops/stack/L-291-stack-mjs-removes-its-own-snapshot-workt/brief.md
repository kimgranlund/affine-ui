# L-291: stack.mjs removes its own snapshot copies

Asked: queued at the user's word (relayed), then "start L-291 and L-288 in parallel" (2026-12-10).
Scope: `scripts/stack.mjs`, `scripts/CLAUDE.md`, `.claude/agents/builder.md`, `.claude/skills/build-loop/briefs.md`, `scripts/check/agents.mjs`.

## Why
Builders may not run git, and `node scripts/stack.mjs snapshot <id>` makes a git worktree in the system temp folder (`affine-snap-<id>-*`). Its only removal is a `git worktree remove --force` that stack.mjs prints, so copies pile up (dozens now), or a builder breaks the rule and runs git (it happened twice today).

## Do
1. `node scripts/stack.mjs snapshot --remove <path>`: removes one snapshot copy that stack.mjs made (refuses any other path: only `affine-snap-*` worktrees of this repo), and prunes the worktree record.
2. `node scripts/stack.mjs snapshot --sweep`: removes every `affine-snap-*` worktree of this repo whose stack layer is not active (done, dropped or unknown), printing each; `--sweep --all` removes them all. Never touches the main checkout, `.claude/worktrees/` lanes or `.green/`.
3. `batch` (or `done`) sweeps the done layers' copies at its end, so nothing lingers by default. Say in `result.md` which you chose.
4. The header of `scripts/stack.mjs`, `scripts/CLAUDE.md`, `.claude/agents/builder.md` and the builder briefs in `briefs.md`: a builder removes its copies with `snapshot --remove`, never git.
5. The check (`scripts/check/agents.mjs`, or the section that already holds stack.mjs fixtures if that is the right one: if it is another module, stop and say which): fixtures in a throwaway repo: `--remove` of a non-snapshot path refused; `--sweep` keeps an active layer's copy and removes a done one's. Each red under a mutation.
6. Run `node scripts/stack.mjs snapshot --sweep` once at the end in the main checkout and report what it removed (copies of L-304, L-288 and L-291 itself are active: they must stay).

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit, no git write by hand (your new command may run git itself; that is its job). Mutate only in `node scripts/stack.mjs snapshot L-291` copies. Scratch scripts: `l291-*`, every `cd` ending `|| exit 1`.
- Builders of L-304 and L-288 work in the same checkout: touch none of their files.
- Test: `node scripts/stack.mjs test L-291 --static`. Write `result.md` here.
