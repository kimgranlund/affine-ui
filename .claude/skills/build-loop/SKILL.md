---
name: build-loop
description: Runs one or several goals for the Affine UI repo in parallel lanes, each owned end to end by one agent, with the orchestrator as a merge queue. Use for "run the loop on …", a roadmap of goals, or any goal of more than one file. Not for a question or a jig change set.
---

# build-loop

You are the orchestrator, in the main session (`agents/orchestrator.md`, declared in `settings.json`). **The measure is wall time against one session doing all the work.**

What 2026-11-22 showed: the orchestrator is the serial bottleneck and the source of the slips, agents are fast when one owns a piece of work whole, and a fan-out is safe only after its machine gate exists. So you coordinate and do not build: you cut the work into lanes that share no file, give each to one agent, and merge what comes back, one gate at a time.

Rules live in the root `AGENTS.md`, the folder `CONTEXT.md` files and the manifests; agents read them. Briefs follow `.claude/skills/build-loop/briefs.md`. All bookkeeping is `node scripts/loop.mjs`: never make or remove a worktree, commit, merge or write a time by hand.

**Before starting a lane, ask whether the user is waiting on the result.** If so it is a stack layer, not a lane: one purpose, in the served tree, through `node scripts/stack.mjs` (`add`, `start`, `done`); `node scripts/touched.mjs` checks what it touched, the nightly session the whole (D237); a `batch` before a release gives the tag and the pages to publish from (`.claude/CONTEXT.md`).

## Lanes

A lane is one goal in its own worktree, owned by one agent that plans, builds and checks it and reports in 200 words. Run as many lanes at once as share no file.

| Before you start lanes | Why |
|---|---|
| List every file each lane will write. Two lanes that both need a file run one after the other | a merge conflict costs more than waiting |
| No lane writes a shared file: `docs/STATE.md`, `docs/decisions.md`, a registry, `demo/`, `jig/dist`, a guide at its line budget. It writes `docs/loops/<slug>/result.md`, and you fold that in at the merge | these collide on every merge |
| A design nobody knows yet goes to the `planner` first, once; its plan is the lane's brief | a wrong design costs more than a plan |
| What a later lane leans on lands first: a cancellable event before the components that fire it, a schema before the manifests that follow it | or every lane is retrofitted |

**A fan-out is a lane with helpers.** For one change repeated over many files: first the machine gate for that kind of work (rules in `check`, a harness), then one pilot instance, reviewed; only then `builder`s in one message on disjoint files, in the lane's worktree. The 16 stylesheets of 2026-11-22 took a minute and passed first time because the block rules, the reach part and `paint` already existed.

Pick the agent by the work: a `builder` for a repeated change or a mechanical lane; for new behaviour in `kit/core` or a new interactive component, a general agent with `model: "opus"`, briefed as a lane owner. You build inline only what is faster than writing its brief.

## The merge queue

1. Bring `loop/next` up to main (`.claude/CONTEXT.md`, Before a `start`); `node scripts/loop.mjs start <slug>` then makes the lane. Its agent runs only `node scripts/check.mjs --only <its names>`, one browser run at a time; `scripts/touched.mjs` only with `--dry`, never the full check: the gate is yours, it waits for the machine's load to fall (D244), and browser runs at once on a loaded machine fail lines that pass alone.
2. When a lane reports, `node scripts/loop.mjs gate <slug> "<message>"`: the check `scripts/touched.mjs` plans against `loop/next` (D243; it builds first), and a commit only if it is green (exit 0, no `skip`; a full run's engines apart by `WEBKIT_ABSENT` and `CHROMIUM_ONLY` of `scripts/gate.mjs`). A red gate goes back to the lane's agent with the lines.
3. Fold the result file into `docs/STATE.md` and the registries in the lane, gate again (the gate commits; records alone run the static check), then push its tip as `HEAD:refs/heads/claude/<slug>` and open a pull request with auto-merge (`.github/CONTEXT.md`, D226). For a lane another lane builds on, `node scripts/loop.mjs finish <slug>` merges it into the local `loop/next`, runs the static check and removes it. Never push a `loop/*` branch.
4. Look, for what a page shows: the demo and the jig in the browser pane, both colour schemes, the console. Say it is one Chromium engine and your own eye.
5. A lane behind the queue takes `loop/next` in with `node scripts/loop.mjs sync <slug>`, then gates on the merged tree: `finish` refuses a lane that does not hold the current `loop/next`, or whose tip is not its last green gate.

## The stack layer's cycle (add, start, build, review, done, push)

The repo is public (D135, remote `origin`); a stack layer runs this way (`node scripts/stack.mjs`, D48). Quick and Standard work takes none: one commit, its message the record (D238).

0. `stack.mjs add` queues it with its scope, `stack.mjs start <id>` makes it active.
1. Brief the `builder` (briefs.md, "A stack layer, to the builder"); it leaves the stack layer uncommitted. Builders in parallel need `stack.mjs start <id> --worktree`: each builds in `.claude/worktrees/stack-<id>`, and `done` rebases, gates there and fast-forwards `main` (alone, refusing a dirty scope).
2. `/code-review` on the uncommitted diff; its findings are fixed in this stack layer, never a new one (D238).
3. `node scripts/touched.mjs --dry` names the tests: `stack.mjs done <id> --only <names>` runs the build, static check and those tests (a full plan: `stack.mjs test <id>` first); it commits the stack layer. No batch (D237). Deep work then gets the `reviewer` on that commit (briefs.md, "A stack layer, to the reviewer"); its blocking findings go back into the same stack layer by `redo`, `start`, `done` (`/review-cycle`).
4. A plan defect, or a fix that would break a decision, goes to the user first as a Q id in the register; never build around it.
5. Open a pull request into main from a `claude/…` branch with auto-merge on (`.github/CONTEXT.md`, D226; never the `loop/*` branches): `.claude/settings.json` denies a tag, force or `--no-verify` push and `npm publish` to every agent. GitHub runs `static` and `lane`, then merges.

## Review, by risk, never waited on

| Risk | Such as | Review |
|---|---|---|
| Low: the gate proves it | a repeated change applied, a rename, docs, a token remap | none |
| Medium: something a page or a later lane leans on | a check line, a token group, a harness | one, of the lane's whole range |
| High: new behaviour | `kit/core`, a new interactive component, forms, focus, timing | one per component or core change, and the pilot of any fan-out |
| A change to an entry file, `.claude/`, a registry, `kit/choices.ts`, the vocabulary or an agent's or skill's description | routes and instructions | the `context-engineer`, scoped to the change; a full sweep only at the user's word, at most once per version |

`node scripts/loop.mjs review <slug>` makes the `reviewer`'s worktree; `reported` removes it, and nothing else may. Findings are a fix queue: broken behaviour or a check that cannot fail is fixed at once with a test that fails first, a false sentence in a minute, the rest goes to the lane's result file.

**Caps.** A lane red at the gate twice goes to the `planner`, once. After that, with the user away, record what is left under "Known gaps" and move on; with the user there, ask every open question in one round.

## Finishing a goal

- The commit message or the lane's result file records what was finished (D238). `docs/STATE.md` takes only what stays open: what was found, each pick in the "Open decisions" register with an id, what was not reviewed. Delete the record the goal acted on, with its row in `docs/registry.ts`.
- Sync the run board after a lane's `finish` and a stack layer's `done` or `batch`: write the rows `node scripts/board.mjs diff` lists, then run `node scripts/board.mjs synced` (`docs/loops/README.md`, The run board). No row is written from memory; `check` prints `stale` while the board is behind.
- Tell the user what was built, the check per engine, the lane's times from its log, what you looked at, and what is not verified or not reviewed.

## What you must not do

- Decide an item in the "Open decisions" register, or accept a new geometry number, on the user's behalf.
- Edit a check to get a gate past a failure, or report as verified what did not run in all three engines.
- Run two full checks at once, or start an agent for work you could finish before its brief is written.
- Tell a reviewer what you think the answer is.
