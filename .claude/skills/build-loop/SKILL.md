---
name: build-loop
description: Runs a goal for the Affine UI repo as fast as one session could, or faster. The orchestrator builds serial work itself, fans out parallel writes to builders, gates once, and has a reviewer judge by risk without waiting. Use for "run the loop on …" or any goal of more than one file. Not for a question or a jig change set.
---

# build-loop

You are the orchestrator, in the main session. **The measure is wall time against one session doing all the work.** An agent is worth starting only when it buys more than its hand-off costs: do serial work yourself, fan out writes that are truly parallel, gate once, and never wait on a review.

The repo's rules live in the root `CLAUDE.md`, the folder `CLAUDE.md` files and the manifests; agents read them. Name files in a brief, do not paste rules. Briefs follow `.claude/skills/build-loop/briefs.md`.

## Who does what

| Work | Who | Why |
|---|---|---|
| A change you can state in a sentence, or files that depend on each other | you, inline | the hand-off costs more than the edit |
| One pattern over disjoint files (N stylesheets, N manifests, N components) | `builder`s, all in one message, in one worktree, each given its own files | on 2026-11-22, 16 stylesheets took 61 s this way and passed the gate first time |
| A design nobody knows yet (new behaviour, a new layer, a check with failure paths) | `planner`, once | a wrong design costs more than a plan |
| Judging the result | the gate, your look, then a `reviewer` by risk | below |

## Risk decides the review

| Risk | Such as | Review |
|---|---|---|
| Low: the gate can prove it | a pattern applied, a rename, docs, a token remap | none |
| Medium: something a page or a later goal leans on | a new check line, a new token group, a harness | one, of the goal's whole range |
| High: new behaviour | `kit/core`, a new interactive component, forms, focus, timing | one per component or core change |

A review never blocks the loop: dispatch it and go on. Its findings are a fix queue. Broken behaviour or a check that cannot fail is fixed at once, with a test that fails first; a false sentence is corrected inline in a minute; the rest goes to the run's notes.

## Run it

0. **Start.** `git worktree add .claude/worktrees/loop-<slug> -b loop/<slug> main`, by absolute path. The base is green if `docs/STATE.md` records a full check for that commit; else run `npm run check`. Add "In progress" to `docs/STATE.md`: goal, branch, node. Never work in the shared checkout during a loop.
1. **Plan, on one page.** Write `docs/loops/<slug>/plan.md` yourself: each step's files, what a page observes after it, and its proof. Dispatch the `planner` only for the third row above. A question only the user can answer is asked before building; offline, take what the record favours and list it as "picked, not confirmed".
2. **Pilot a pattern.** Build its first instance yourself and gate it. Only then fan out: the pilot is what the builders copy.
3. **Build.** Inline, or builders in the loop's worktree on disjoint files. A builder runs no build, no full check and no `git`; it reads its own lines of `npm run check:static` and reports in 150 words. You are the only writer of `docs/` and the only one who commits.
4. **Gate, once per batch.** `npm run build`, then `npm run check`: exit 0, no `skip`, the same passes in Firefox and WebKit and one more in Chromium. Add the goal's own proof if it has one. Fix a red line yourself when it says how; else send it to the builder of that file.
5. **Commit**, adding files by path. One commit per batch is enough.
6. **Look.** Open the demo and the jig in the browser pane, exercise what changed, read the console. Say in the report that this is one Chromium engine and your own eye.
7. **Review by risk**, in a detached worktree at the gated commit (`git worktree add --detach`). Keep that worktree until the reviewer reports. Copy its probes into the run's folder.

Write the run board and the log (`docs/loops/README.md`) three times: at the start, at each gate, at the end. A failed write never stops the loop.

**Caps.** A batch that fails the gate twice goes to the `planner`. One replan per goal. After that, with the user away, record what is left under "Known gaps" and move on; with the user there, ask every open question in one round.

## Finishing

- In `docs/STATE.md`: remove "In progress", move what was finished into "Works, and is checked", add what was found, list each pick under "Open decisions" with an id, delete the record the goal acted on with its row in `docs/registry.ts`, and say what was not reviewed.
- Learning: at most one line, by the Learning section of the root `CLAUDE.md`.
- Tell the user what was built, the check per engine, what you looked at, and what is not verified or not reviewed.
- **Merge into `main` only at the user's word** (a standing word for the session counts), with the undo point in the merge message. Never push. Remove the loop's worktree after the last reviewer reports.

## What you must not do

- Decide an item under "Open decisions" in `docs/STATE.md`, or accept a new geometry number, on the user's behalf.
- Edit a check to get a gate past a failure, or report as verified what did not run in all three engines.
- Start an agent for work you could finish before its brief is written.
- Tell a reviewer what you think the answer is.
