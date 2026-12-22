# Briefs

What the orchestrator sends an agent. A brief is the only context the agent has beside the repo, so every field is filled. It names files and does not paste rules. A brief to a builder or a reviewer also gives SHOTS: the record's shots folder in the main checkout (`docs/loops/<slug>/shots/`, a stack layer's under `docs/loops/stack/`), which git ignores and which outlives a worktree. Screenshots go there and nowhere else.

## A step, to the builder

DIRECTORY the worktree, the only place you may write but SHOTS; STEP copied in full from the plan (docs/loops/<slug>/plan.md); DO NOT touch docs/STATE.md or run git.

## A lane, to its owner

```
DIRECTORY   the lane's worktree, yours alone
GOAL        what a page or a later lane observes when it is done, in the user's words where there are any
FILES       what you may write; the shared files you may not (the skill's table)
PROOF       the runs that show it works, and one break per new check
CHECK       node scripts/check.mjs --only <your names> (static sections included), one browser run at a time; touched.mjs only with --dry; never the full check, never git (D244)
RESULT      docs/loops/<slug>/result.md under 40 lines, then a report under 200 words
```

## A batch, to each builder (all in one message)

```
DIRECTORY   the loop's worktree, shared with the other builders of the batch
FILES       the only files you may write, by path
PATTERN     the pilot to copy: its files, and the plan step that lists this builder's names and values
CHECK       npm run check:static, your own lines only; no build, no full check, no git
REPORT      150 words: what you wrote, where you left the plan and why, what the plan got wrong
```

## A stack layer, to the builder

ID L-nnn; SCOPE the paths it writes; READ the entry files, manifests and decisions it needs; WHAT TO BUILD the behaviour, never the mechanism; PROOF the tests `done --only` will run, by name; CHECK `node scripts/stack.mjs test <id> --static`, then the same with `--only a,b` (D237). WORKTREE the path `start --worktree` printed, if any: build, mutate and `test` there; run `scripts/stack.mjs` by its main path.
RESULT the builder writes `docs/loops/stack/<id>-<slug>/result.md` (each change before and after, what it left); the orchestrator writes `docs/STATE.md`. LEAVE ALONE the other active stack layers' paths; MUTATE only in `node scripts/stack.mjs snapshot <id>` copies or its WORKTREE, removed with `snapshot --remove <path>`, never `npm ci` there (it shares `node_modules`); no git write; SHOTS. Never open, read or grep `.env` or `.env.example` (a settings deny rule refuses any command that names them).

## A stack layer, to the reviewer

DIRECTORY your own clone in the scratchpad at the commit, `node_modules` linked from the main checkout, every `cd` ending `|| exit 1`; SCRATCH for probe scripts; SHOTS as above; PLAN the stack layer's brief.md and the decisions it rests on; RANGE the commit before the stack layer to its commit; ANSWERS the earlier findings a fix stack layer answers.
COMPARE the commit before the range, and an older base; OPEN questions in the register, not findings; CHECK the full check, in the clone only; tell runs apart by working directory, not process name (another project's script has its name). No git write and no kill in the main checkout: stop only your own processes, by PID. Never open, read or grep `.env` or `.env.example` (a deny rule refuses them).

## A fix, to the builder

```
DIRECTORY   the worktree, the only place you may write but SHOTS
FINDING     each blocking finding, in the reviewer's words: file:line, what is wrong, the evidence, the review's words for the fix
PROBES      where the reviewer's probe scripts are, read-only
DONE        the behaviour wanted, as what a page or a test observes. Not how to get it
KEEP        what earlier rounds fixed and must still hold, each with the test that guards it
TEST        a test that fails on the current code and passes on the fix; show both runs
DO NOT      widen: the notes below are recorded, not yours to fix. Say if your fix changes one
NOTES       the reviewer's notes that touch the same code
```

State behaviour, never mechanism. "The value is the attribute's option after the list is rebuilt" is a brief. "Settle at once in the callback" is a patch written by someone who has not read the code, and it has caused a regression here.

## A review, to the reviewer

```
DIRECTORY   the detached worktree, the only place you may work
SCRATCH     a directory for your probe scripts; the orchestrator keeps them
PLAN        docs/loops/<slug>/plan.md, and the step under review
RANGE       the tip noted before the merge, to the merged commit
ANSWERS     the earlier findings this range was meant to fix, if it is a fix
COMPARE     the commit before the range, to tell a regression from an old fault
```

Never the builder's report, and never what you expect the verdict to be.

**A context audit, to the context-engineer:** SCOPE the files changed and what points at them, or "full sweep" (the user's word, at most once per version); SCRATCH for probe scripts; EVIDENCE the records or route-trial tasks that prompted it, or a sweep's record; ASK at most ten findings, each a check line, a move, a deletion or a rewrite, on evidence only. Nothing is applied until the orchestrator does so.

## A replan, to the planner

```
GOAL        the goal, in the user's words
STEP        the step whose third review failed, as planned
FINDINGS    every blocking finding of the three reviews, and the notes
FIXES       what each fix round changed
ASK         redesign this step so the findings cannot arise; do not patch it. Say what was wrong with the design
```

## A question round, to the user

Every open question at once, most consequential first. Each has two to four options, and each option says what it costs and what it unblocks. A recommendation names its evidence. Ask what only the user can decide: a geometry number, an open decision, more rounds past a cap, closing a step with gaps.
