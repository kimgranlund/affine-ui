# Affine UI

Claude Code's entry. The repo's instructions are in `AGENTS.md`, which every agent reads; this file imports it, the orchestrator's guide and the state digest, so they load at session start (D230).

@AGENTS.md

@.claude/CONTEXT.md

## Current state

@docs/STATE.digest.md

## When compacting

Keep: the task in hand, which files you changed, the last `npm run check` result, and any open question for the user. The rules above reload from this file and the files it imports. A folder's `CONTEXT.md` does not: read it again before editing there (`AGENTS.md`, "Where things are").
