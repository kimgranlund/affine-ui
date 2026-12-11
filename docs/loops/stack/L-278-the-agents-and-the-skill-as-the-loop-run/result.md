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

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-278 and L-279 (2026-12-10, at ee968ae3)** passed both, notes only: the static check in a clone, 521 passes, nine mutations red. False sentences, with corrected wording in the reviewer's report: SKILL.md's `done` runs tests only with `--only`; the cycle omits `add` and `start`; "WebKit is refused" is true of `batch` only; reviewer.md sends a plan defect to the user and to the planner; builder.md's SHOTS-only and no-git lines contradict its snapshot copies; builder.md runs the static check in the tree where `stack.mjs`'s header says `test <id>`; the orchestrator's stack route still says "a layer"; `.claude/CLAUDE.md` names a skill table that reads report blocks, which does not exist; `docs/loops/README.md` says `stack.mjs` writes a result. The templates lack a stack layer's id, the tests for `done --only`, whether a result.md is written, a fix layer's FINDING fields, a reviewer's clone recipe, its no-git-write-or-kill rule and which check to run. Held by nothing: `check.yml`, backticked commands with a space, a bare "layer" in the agents, `kit/core/CLAUDE.md`'s pointer. L-279: every line traces to a failed review; its measuring section should name `fit.js` (D129) and drop "allow its zoom rounding" (L-216 dropped it); no result.md; the queue's commit id was the pre-amend one (corrected). L-288 is needed: none of the faults behind L-279's lines were under `kit/core/`. The fixes are L-296.
