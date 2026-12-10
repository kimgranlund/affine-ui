# L-278 result

Status: record.

## What changed

- `.claude/skills/build-loop/SKILL.md`: "Never push" now reads "Never push a `loop/*` branch"; a section "The stack layer's cycle" (done, batch, reviewer in its clone, verdict in `docs/STATE.md`, fix layer, plan defect to the user as a Q id, push of `main` and tags after a green batch at the user's word with `/code-review` locally first).
- `.claude/skills/build-loop/briefs.md`: two templates, a stack layer to the builder and to the reviewer, each with the `.env` line verbatim.
- `.claude/agents/builder.md`, `reviewer.md`: one stack paragraph each. Report blocks unchanged, so the skill's table is unchanged.
- `.claude/CLAUDE.md`: no change; it holds no "no remote" sentence (that one is in `docs/STATE.md`, the orchestrator's).

## Picks, not confirmed

- The workflow is named in prose, not as a backticked path, since L-276 may not have added it yet.
- Template field names ("WHAT TO BUILD", "MUTATE", "LEAVE ALONE", "OPEN", "ENV") are mine; ENV and MUTATE are extra to the user's list.
