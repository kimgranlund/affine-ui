# docs/loops/

Status: maintained.

One folder per lane of the build-loop (`.claude/CLAUDE.md`), on the lane's branch and merged with it; a fix lane after a review is named `…-fix`. It is the lane's record: what a later session, or the next goal, needs from it.

```
<slug>/plan.md     the planner's plan, when the goal had one, and each replan under a dated heading
<slug>/log.md      written by scripts/loop.mjs: one row per command, the clock's time (UTC) and its result (a gate's passes per engine)
<slug>/result.md   the lane's report: what it built, its picks, what it found, sentences for the guides
<slug>/probes/     the reviewers' probe scripts, unedited, in a folder per review
```

- **The result** is folded by the orchestrator into `docs/STATE.md`, the registries and the guides at the merge; a pick not confirmed goes in the register. What stays in the file is history.
- **The log** is for tuning the loop: which lanes needed a second gate, how long a gate takes, when a review went out. Read it before changing a cap or an agent's effort.
- **Probes** are scratch quality and `npm run check` does not run them. Their paths are stale. Read one for its scenarios before running it (some, in `change-controls` and `change-path`, restore files with `git checkout -- .`, which wipes uncommitted work); a step may turn a probe into a test.
- The two runs before this folder existed kept nothing here.

## The run board

"Affine UI Runs", https://claude.ai/artifact/3J8GqoN3Zk9QkAiyZ7XjAL, shows every run live: waiting on the user, now, queued, done. It reads two collections of its own database, which an orchestrator writes with the `ArtifactData` tool. Write when you leave a node, with the log line; a failed write never stops the loop.

```
runs/<slug>          title, order, state (queued | running | waiting | done), node, step (in hand),
                     branch, steps_total, steps_merged, steps_passed, check, note,
                     waiting (the question, when state is waiting), updated (ISO time, UTC)
steps/<slug>.S<nn>   run (<slug>), n ("S6"), order (6), title, state, rounds, note, updated
```

- A step's `state` is one of queued, building, built, merged, in review, passed, failed, gap.
- Write every step as queued when the plan is final, so the board shows the queue.
- Set a run to `waiting` with the question whenever the loop stops for the user, and back to `running` when they answer.
- Read a document before you change it and pass its `version`: the tool refuses an unpinned write to an existing row.
- The board is private to its owner. A session under another account cannot write to it; say so in the report and carry on.

`docs/loops/stack/` holds the layer stack: `docs/loops/stack/queue.json` and a folder per layer (brief, log, result), written by `scripts/stack.mjs`, whose header describes them.
