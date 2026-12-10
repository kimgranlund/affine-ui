# L-294: Stack layers in their own worktrees: stack.mjs start --worktree builds a layer apart from the served tree and done gates it there and lands it on main, so parallel builders never see each other's half-done edits

Status: record.

Asked, in these words: "address the known limits as well"

Scope: `scripts/stack.mjs`, `scripts/CLAUDE.md`, `.claude/skills/build-loop`, `.claude/agents/builder.md`.
After: L-291.
