# L-291 result

Built: `snapshot --remove <path>` and `snapshot --sweep [--all]` in `scripts/stack.mjs`.

- `--remove` takes a copy's folder or its `tree`, and only if `git worktree list` holds it and its folder is `affine-snap-<id>-*` directly in the temp folder; any other path is refused. It removes the worktree, the folder and prunes.
- `--sweep` removes every such copy whose stack layer is not active (done, dropped or unknown), printing each; `--all` removes the active ones too. It touches nothing else (the main checkout, `.claude/worktrees/`, `.green/`).
- Chosen: `done` and `batch` both sweep at their end (after the commits, after the tag), so nothing lingers by default. `snapshot`'s own message now says to remove with `snapshot --remove`.
- Docs: the `stack.mjs` header, `scripts/CLAUDE.md`, `.claude/agents/builder.md`, the builder brief in `.claude/skills/build-loop/briefs.md`.

Not built: item 5 (check fixtures). The stack fixtures (a throwaway repo with `STACK_ROOT`) are in `scripts/check/kit.mjs`, the gate block, not `scripts/check/agents.mjs`; the brief says to stop for another module. Proven by hand instead in a throwaway repo (scratch `l291-repo`): `--remove /etc` refused; `--sweep` removed the done layer's copy and kept the active one's; `--sweep --all` removed it. No mutation was run, since no check line holds it yet.
