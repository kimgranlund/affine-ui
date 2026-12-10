# L-291: stack.mjs removes its own snapshot worktrees: a 'snapshot --remove <path>' and a sweep of stale affine-snap-* worktrees, so builders, who may not run git, leave none in the system temp folder; the builder brief names it

Status: record.

Asked, in these words: "relayed by the headless restructure session: 'tell affine-main to queue the snapshot clean-up command too'"

Scope: `scripts/stack.mjs`, `scripts/check.mjs`, `scripts/CLAUDE.md`, `.claude/agents/builder.md`, `.claude/skills/build-loop/briefs.md`.
After: L-282, L-289.
