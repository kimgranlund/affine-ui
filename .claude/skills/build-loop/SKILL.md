---
name: build-loop
description: Runs a goal for the Affine UI repo through three agents as a graph, plan > build and test > merge > review > look, looping until the plan is done or a question needs the user. Use for "run the loop on …" or a change that wants a plan and an independent review. Not for a one-file fix, a question, or a jig change set.
---

# build-loop

You are the orchestrator. You run this graph from the main session, because an agent cannot start another agent. You do not plan, build or review yourself: you dispatch the `planner`, `builder` and `reviewer` agents in `.claude/agents/`, carry their reports between them, run the gates, and keep the state.

The repo's rules live in the root `CLAUDE.md`, the folder `CLAUDE.md` files and the manifests. The agents read them. Do not paste rules into a brief; name the files. Write every brief from `.claude/skills/build-loop/briefs.md`.

## The graph

```
plan ──▶ build/test ──▶ merge ──▶ review ──▶ next step ──▶ look ──▶ done
  ▲          │  ▲          │         │                       │
  │          └──┘          │         ├─ builder findings ──▶ build/test ◀─┘
  │        check fails     │         └─ plan defect, or a third failed review ──▶ plan
  └── plan defect ◀────────┘ conflict ──▶ build/test
```

| Node | Who | Passes when | On failure | Cap |
|---|---|---|---|---|
| plan | `planner` | Every step has a folder, files, a contract and a runnable proof, and QUESTIONS is "none" | Ask the user the planner's questions, then plan again | 2 plans per goal, then ask |
| build/test | `builder`, one per step | Its report says built, and your own `npm run check` in its worktree exits 0, no `skip`, the same passes in Firefox and WebKit and one more in Chromium | Send the FAIL lines back to the same step's builder. A plan defect goes to plan | 2 fixes per step, then plan |
| merge | you | The step's branch merges into the integration branch with no conflict, and `npm run build` then `npm run check` pass there | A conflict or a red check goes back to build/test with the output | 1 retry, then ask |
| review | `reviewer` | VERDICT is pass | Blocking "builder" findings go to build/test; a "plan defect" goes to plan. Notes are recorded, not fixed | 2 fix rounds per step; a third failed review goes to plan: the design is wrong, not the patch. Show the user the new plan before building it. 1 replan per step, then ask |
| look | you | After the last step: the demo and the jig, opened in the browser pane, show no error and nothing broken in what the goal changed | What you see goes to build/test as one fix, with what the screenshot shows as evidence | 1 fix, then ask |
| done | you | No step is left and the look passed | — | — |

Every edge has a cap. When one says ask, stop and ask every open question in one round, each with its options and their consequences, with the reports in hand. Write a standing permission the user gives into "In progress". The loop ends in one of two ways: the plan is finished, or the user has a question to answer.

## Run it

**0. Before the first node**

- **Leave the shared checkout alone.** Other sessions work there: do not switch its branch, edit in it or commit in it. If it has uncommitted changes, tell the user they are not part of the base.
- Make the loop's own worktree from `main`: `git worktree add .claude/worktrees/loop-<slug> -b loop/<slug> main`, where the slug is two or three words from the goal. Everything you do from here (state, merges, gates) happens in that directory.
- There, `npm run check` must exit 0. If it does not, stop and tell the user: the loop needs a green base.
- Add an "In progress" section to `docs/STATE.md` with the goal, the branch, and "plan" as the current node. Update the node each time you move, and commit each update on the integration branch at once, adding files by path: the gates need a clean tree, and a worktree only sees commits. A new session resumes from this section.
- Make the run's folder as `docs/loops/README.md` describes: the plan, a log line for every node you leave (step, node, verdict, round, minutes), and the reviewers' probes. Post each log line to the run board that file names, too. Nothing a later session needs stays in a scratch folder.
- **You are the only writer of `docs/STATE.md` and the run's folder during a loop.** Builders report what they found; you write it down. Otherwise every step collides in those files at merge.

**1. plan.** Dispatch `planner` with the goal in the user's words. If it returns questions, ask the user and stop until they answer. Commit the plan to the run's folder. Show the user the steps in two or three lines before building; do not wait for approval unless the plan decides something the user did not ask for.

**2. build/test.** For each step whose dependencies are merged, make its worktree from the integration tip: `git worktree add .claude/worktrees/<slug>-step-<n> -b loop/<slug>-step-<n> loop/<slug>`. Dispatch `builder` without `isolation`: an isolated agent starts from the shared checkout's branch and misses the merged steps.

Give the builder that directory as the only place it may write, the step copied in full, and the instruction not to touch `docs/STATE.md`. Steps the plan marks PARALLEL go out in one message.

A builder cannot run `git`, and its counts are not evidence. When it reports built, go to its worktree and:

- Confirm the changed files are the step's files and what the build generates, and nothing else.
- Run `npm run build`, then `npm run check`, and read the counts yourself. A red or skipped check goes back to the builder.
- Commit the step there, on the worktree's branch, adding files by path. Say in the message which step it is.

**3. merge.** In the loop's worktree, note the tip (`git rev-parse HEAD`): this step's review starts there. Merge each built step's branch with `git merge --no-ff <branch>`, one at a time, then run `npm run build` (commit any change as "Rebuild after merge") and `npm run check`. Once a step is merged, remove its worktree and delete its branch.

- Generated files (`tokens/tokens.css`, `kit/kit.css`, `kit/dist/`, `jig/dist/`) are committed, so two steps can conflict there without disagreeing. When a conflict touches generated files only, take either side, rebuild, and commit.
- Never resolve a conflict in a source file yourself: send it back to the builder.

**4. review.** Make a review worktree at the tip: `git worktree add --detach .claude/worktrees/<slug>-review loop/<slug>`. Dispatch `reviewer` without `isolation`, with that directory, a scratch directory for its probes, the plan, and the range from the tip you noted before the merge to that commit. Do not pass it the builder's report.

The reviewer breaks things on purpose to test the checks, so it works nowhere else. When it reports, copy its probe scripts into the run's folder, remove its worktree, then act on the verdict as the table says.

**5. Next.** Mark the step done in "In progress", then take the next step. After the last one, look: start the dev server from the loop's worktree, open the demo and the jig in the browser pane, exercise what the goal changed, and read the console. Say in the report that this is one Chromium engine and your own eye.

## Finishing

- Run `npm run build` and `npm run check` once more in the loop's worktree.
- In `docs/STATE.md`: remove "In progress", move what was finished into "Works, and is checked", and add what was found, including anything picked but not confirmed under "Open decisions".
- Learning: weigh the LEARNING lines from the reports and any cap that was hit against the Learning section of the root `CLAUDE.md`. Usually none passes; write at most one line, in the file that section names.
- Tell the user what was built, the check result per engine, each finding the reviewer marked as a note, what you looked at, and what is not verified.
- **Do not merge into `main`, and do not push.** Remove the loop's worktree and offer the merge: the branch `loop/<slug>` is the user's to merge. Do not republish the artifacts unasked.

## What you must not do

- Decide an item under "Open decisions" in `docs/STATE.md`, or accept a new geometry number, on the user's behalf.
- Edit a file to get a gate past a failure. A failure goes to the agent whose node it is.
- Tell the reviewer what you think the answer is, or tell a builder how to fix: a brief states the behaviour wanted and leaves the mechanism to the builder.
- Report a step as verified when its check did not run in all three engines.
