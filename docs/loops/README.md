# docs/loops/

Status: maintained.

One folder per lane of the build-loop (`.claude/CONTEXT.md`), on the lane's branch and merged with it; a fix lane after a review is named `…-fix`. It is the lane's record: what a later session, or the next goal, needs from it.

```
<slug>/plan.md     the planner's plan, when the goal had one, and each replan under a dated heading
<slug>/log.md      written by scripts/loop.mjs: one row per command, the clock's time (UTC) and its result (a gate's passes per engine)
<slug>/result.md   the lane's report: what it built, its picks, what it found, sentences for the guides
<slug>/probes/     the reviewers' probe scripts, unedited, in a folder per review
<slug>/shots/      builders' and reviewers' screenshots (D63); git ignores it, so they stay on the machine that took them
```

- **The result** is folded by the orchestrator into `docs/STATE.md`, the registries and the guides at the merge; a pick not confirmed goes in the register. What stays in the file is history.
- **The log** is for tuning the loop: which lanes needed a second gate, how long a gate takes, when a review went out. Read it before changing a cap or an agent's effort.
- **Probes** are scratch quality and `npm run check` does not run them. Their paths are stale. Read one for its scenarios before running it (some, in `change-controls` and `change-path`, restore files with `git checkout -- .`, which wipes uncommitted work); a step may turn a probe into a test.
- The two runs before this folder existed kept nothing here.

## The run board

"Affine UI Runs", https://claude.ai/artifact/4VBSsBcDCc2mbuFjGsESXn, shows every run live: waiting on the user, now, queued, done. It reads two collections of its own database, which only an orchestrator session can write (`ArtifactData`). `scripts/board.mjs` derives the rows from the records (each lane's log that `scripts/loop.mjs` wrote, `docs/loops/stack/queue.json` and the stack layers' logs, the register in `docs/STATE.md`), and `check` prints `stale` while the board is behind `docs/loops/board.synced.json`.

```
runs/<slug>          title, order, state (queued | running | waiting | done), node, step (in hand),
                     branch, steps_total, steps_merged, steps_passed, check, note,
                     waiting (the question, when state is waiting), updated (ISO time, UTC)
steps/<slug>.S<nn>   run (<slug>), n ("S6"), order (6), title, state, rounds, note, updated
steps/stack.L-<nnn>  run (stack), n (the stack layer's id), order (its number), title, state, note, updated
```

- **Sync** after `node scripts/stack.mjs done` or `batch` and a lane's `finish`: `node scripts/board.mjs diff --out <scratch dir>`, write each listed file's `data` (`set` a new row, `update` an existing one, pinned to the version read), then `node scripts/board.mjs synced`. A failed write never stops the loop: leave `synced` unrun, and the next check says so.
- A field the records cannot prove is left out, so a merge keeps what a person wrote (a lane's `note`, its steps). Fields listed `createOnly` (a lane's `title` and `order`, the stack's and the register's `order`) are written only when the row is new.
- Runs: one per lane (done once its log has a `finish` row, else running; `check` its last `gate` row); `stack`, the work stack; `register`, waiting, listing the open question ids.
- A stack layer's state: queued, building (active), merged (done, in no green batch yet), passed (in a green batch, named in its note), gap (dropped, the reason in its note).
- A step's `state` is one of queued, building, built, merged, in review, passed, failed, gap. A lane's own steps and a `waiting` on a lane are still written by hand, read first.
- The board is private to its owner. A session under another account cannot write to it; say so in the report and carry on.

`docs/loops/stack/` holds the work stack: `docs/loops/stack/queue.json` and a folder per stack layer (brief, log, result). `scripts/stack.mjs` writes the brief, log and queue (its header describes them), the builder the result; builders add an ignored shots folder. A green batch keeps the pages it checked in .green/green-<n>/ at the root, ignored, with their hashes: the generated files are not in git (D63), so a page is published from there.
