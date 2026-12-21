# L-290 result

Written afterwards from its commit, c338605b (2026-12-10), at the review of 2026-12-11 (L-343).

Built: `.claude/agents/context-engineer.md`, a read-only subagent (`tools: Read, Grep, Glob, Bash`, `model: opus`, `effort: medium`). It audits entry, index and registry files, routing and instructions, on evidence only; four action kinds (a check line, a move, a deletion, a rewrite); at most ten findings a run; scoped triggers; the full sweep at the user's word, at most once per version. The build-loop skill's table has a row for it and `briefs.md` a template (2 lines).
`scripts/check/agents.mjs`: `roles` gains `'context-engineer': 'read'`; `toolProblem(kind, tools)` is one function for the real loop and a fixture that adds `Edit` or `Write` to each read-only role's own tools and expects a refusal. `.claude/CLAUDE.md` and the root `CLAUDE.md` count four subagents and name the new one.
Files changed (14): `.claude/CLAUDE.md`, `.claude/agents/context-engineer.md`, `.claude/skills/build-loop/SKILL.md`, `.claude/skills/build-loop/briefs.md`, `CLAUDE.md`, `scripts/check/agents.mjs`, `docs/loops/stack/queue.json`, and the records of L-290 and the two layers queued with it.
Its brief named `scripts/check.mjs` as a file of its scope; the commit changed `scripts/check/agents.mjs` instead, and the root `CLAUDE.md`. The brief now says so.

Found by the review (L-280's result, "## Review", notes 7 to 9), fixed in L-343: an agent with no `tools:` line inherited every tool and no check line failed, and `NotebookEdit` was not refused; both are held now, with fixtures. The context-engineer's evidence (it allows "a command's output", where D138 says only the records or the route trial) is Q68, the user's.
