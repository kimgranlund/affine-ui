# .claude/

How Claude Code works in this repo: three agents, one skill that runs them as a loop, and the settings.

```
agents/planner.md            read-only: a goal into steps, each with a contract and a proof
agents/builder.md            builds one step, runs the build and the check
agents/reviewer.md           read-only: reviews merged work against the plan
skills/build-loop/SKILL.md   the graph: plan > build/test > merge > review > look, with a cap on every edge
skills/build-loop/briefs.md  what the orchestrator sends each agent, and the user
settings.json                commands allowed without a prompt; generated files denied
launch.json                  the dev server for the preview pane
```

## Consume

- **Run the loop:** `/build-loop <goal>`. It works in its own worktree under `.claude/worktrees` on a branch `loop/<slug>`. It never switches the shared checkout and never merges into `main`; that is yours to do.
- **Use one agent alone:** ask for it by name, for example "have the reviewer look at the last commit".
- The loop keeps its place in an "In progress" section of `docs/STATE.md` on its branch, and its plan, log and reviewers' probes in a folder under `docs/loops/`. A new session finds the loop's worktree with `git worktree list` and picks it up there.
- It needs a green `npm run check` on `main` to start, and it commits as it goes: each builder and the reviewer gets a worktree the loop makes, which only sees commits. Uncommitted work in the shared checkout is not part of the base.
- Agents and skills load when a session starts. After changing one, start a new session.

## Author

- **An agent carries a role, not the rules.** The rules are in the root `CLAUDE.md`, the folder `CLAUDE.md` files and the manifests. An agent names those files; it does not copy from them. A rule then changes in one place.
- `planner` and `reviewer` are read-only: no `Edit` or `Write` in their `tools`. `npm run check` fails if they gain one.
- Every file path and `npm run` script an agent or the skill names in backticks must exist. `npm run check` fails on one that does not, so rename a file and its mentions together.
- **Models** are pinned by alias (`model:`), so they follow upgrades: planner `opus`, builder `sonnet`, reviewer `fable`. The reviewer must be pinned and differ from the builder, or a review repeats the builder's blind spots; `npm run check` fails otherwise.
- **Effort** (`effort:`) is high for planner and reviewer, medium for the builder, which runs most often on the smallest task. Raise the builder's only if a real run shows it failing steps.
- **A reviewer's finding blocks only for a broken contract, a false sentence or a regression.** A step's third failed review sends it to the planner. Change that rule in `agents/reviewer.md` and the skill's table together.
- Each agent ends with a fixed report block. The skill reads those blocks; change a block and the skill's table together.
- A new node in the graph needs a row in the skill's table with a pass condition, a failure edge and a cap.
