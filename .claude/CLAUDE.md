# .claude/

How Claude Code works in this repo: the main session's agent, four subagents, a skill that runs goals as lanes through a merge queue, three skills that route the orchestrator's recurring work, and the settings.

```
agents/orchestrator.md       the main session (settings.json "agent"): routes each request, merges, keeps the records
agents/planner.md            read-only: a goal into steps, each with a contract and a proof
agents/builder.md            builds one step or a mechanical lane, runs the build and the check
agents/reviewer.md           read-only: reviews merged work against the plan
agents/context-engineer.md   read-only: audits entry files, routes and instructions on evidence, at most ten findings a run
skills/build-loop/SKILL.md   the loop: lanes that share no file, a merge queue, review by risk
skills/build-loop/briefs.md  what the orchestrator sends each agent, and the user
skills/review-cycle/SKILL.md a stack layer's review: the reviewer, the verdict, a fix stack layer, its batch, the push
skills/publish/SKILL.md      pages and npm packages from a green batch's copy, at the user's word
skills/add-component/SKILL.md a new component as a stack layer: every file it touches
rules/<topic>.md             what to drive before a fix is done, loaded by `paths:` globs when a matching file is read
settings.json                the main agent; commands allowed without a prompt; edits to every generated file denied
launch.json                  the dev server for the preview pane (npm run serve)
```

## What loads when

- **Always, at session start:** `CLAUDE.md`, which imports `AGENTS.md` (with `docs/STATE.digest.md`, generated: the version, last green, register, Tracked and open stack layers; `docs/STATE.md` is read on demand, by part), `.claude/CLAUDE.md`, the memory index, the skill listing and the agent descriptions.
- **On reading a file in a folder:** the file under `.claude/rules/` whose `paths:` globs match the file read, written or edited; it is dropped on compaction until a matching file is touched again. A folder's INDEX.md and CONTEXT.md never load by themselves (D230): read them before changing the folder.
- **On use:** a skill's body when it is invoked, an agent's body when it is delegated to. A subagent gets the same entry files and loads rules as it reads, not the conversation; a brief names the folder INDEX.md it must read.
- A lesson about a kind of work goes in a rule whose `paths:` name the code it is about, not in the folder where the review sat; `npm run check` holds the rules to the entry-file budget.

## Consume

- **Run the loop:** `/build-loop <goal>`; the main session is the orchestrator. Each goal is a lane, owned by one agent, in `.claude/worktrees/lane-<slug>` on a branch `loop/<slug>`. Every step of the bookkeeping is `node scripts/loop.mjs`, never git by hand (`scripts/INDEX.md` lists the commands). The shared checkout is never switched.
- **The queue** is the branch `loop/next`, in `.claude/worktrees/next`. `start` makes a lane from it; `gate` builds, runs the full check and commits only if it is green.
- `finish` merges the gated commit into `loop/next`, runs the static check (which builds first) and removes the lane; `land` fast-forwards `main` to `loop/next` when `main` has no uncommitted change. A lane behind the queue runs `sync`, then gates again. Merging is at the user's word.
- **What a lane writes:** its own files and `docs/loops/<slug>/result.md`, never a shared file (`docs/STATE.md`, `docs/decisions.md`, a registry, a guide at its budget). The orchestrator folds the result into those before `finish`; `scripts/loop.mjs` writes the lane's log. `checkpoint` commits a lane without a gate, for a review of work that is red on purpose; `finish` still needs a gate.
- **Review, by risk:** `review <slug>` makes a detached worktree at the lane's tip for the `reviewer`, and `reported` removes it. Findings go to a fix lane (named `…-fix`), each proven by a test that fails first; a false sentence is fixed at once.
- **Published pages:** the generated files are not in git (D63); what is published is, in `artifacts/` (D213). When a build changes `site/dist/site.html`, `demo/dist/demo.html` or `jig/dist/jig.html`, `check` prints `stale`. `/publish` copies the green batch's page into `artifacts/`, writes its hash into `docs/registry.ts` and uploads from there (GitHub Pages follows the release tag, D205); the packages too.
- **Work the user is waiting on** runs as stack layers in the main checkout, the tree the dev server serves, through `node scripts/stack.mjs` (its header lists the commands; D48): `done` gates several together, `test <id>` checks one alone in a copy. A stack layer has a folder under `docs/loops/stack/`, a declared scope and one commit; two are active together only when their scopes do not overlap.
- **A stack layer's review:** `/review-cycle` (review, verdict, fix stack layer, batch, push). **A new component:** `/add-component`.
- **A prototype, not a stack layer or a lane:** an idea not yet decided, or one the user asks to see before deciding, is a folder in `prototypes/` (`prototypes/INDEX.md`). It changes nothing in the system; once decided, the item is built as a stack layer or a lane.
- `batch` runs the full check on a clean snapshot of HEAD (the check builds first) and tags it `green-<n>`. It keeps the pages it checked in .green/green-<n>/ and prints each one's hash: publish only those. Lanes remain for work the user is not waiting on.
- **In a Claude Code session on the web** (environment setup: `scripts/cloud-setup.sh`, Full network): build, `check`, stack layers and `batch` run; `batch` tags nothing (the proxy refuses a tag push) and `.github/workflows/green-tag.yml` tags the record's commit once `main` is pushed. Artifact pages (`/publish`) and the user's `v<version>` tag stay on the desktop.
- **Use one agent alone:** ask for it by name, for example "have the reviewer look at the last commit". A new session finds open lanes with `git worktree list`.
- Agents and skills load when a session starts. After changing one, start a new session.

## Author

- **An agent carries a role, not the rules.** The rules are in `AGENTS.md`, the folder INDEX.md files and the manifests. An agent names those files; it does not copy from them. A rule then changes in one place.
- `planner`, `reviewer` and `context-engineer` are read-only: no `Edit` or `Write` in their `tools`. `npm run check` fails if they gain one.
- Every file path and `npm run` script an agent, the skill or this file names in backticks must exist. `npm run check` fails on one that does not, so rename a file and its mentions together.
- **Models** are pinned by alias (`model:`), so they follow upgrades: planner `opus`, builder `sonnet`, reviewer `fable`, context-engineer `opus`. The reviewer must be pinned and differ from the builder, or a review repeats the builder's blind spots; `npm run check` fails otherwise.
- **Effort** (`effort:`) is high for planner and reviewer, medium for the builder, which runs most often on the smallest task. Raise the builder's only if a real run shows it failing steps.
- **The loop is measured against one session doing all the work.** Goals run as lanes that share no file, each owned whole by one agent; the orchestrator is the merge queue, gates one lane at a time through `scripts/loop.mjs`, and never waits on a review. Change the design in the skill.
- **A reviewer's finding blocks only for broken behaviour, a check that cannot fail, or a regression**; a false sentence is a note the orchestrator fixes at once. Change that rule in `agents/reviewer.md` and the skill together.
- Each agent ends with a fixed report block. The orchestrator reads those blocks and acts on them; no table or script parses them, so a changed block needs no other file.
- A new kind of work or risk needs a row in one of the skill's tables.

## Cloud sessions

The user works here in Claude Code cloud sessions too (D190, D191, 2026-12-13). A `SessionStart` hook in `.claude/settings.json` runs `scripts/cloud-setup.sh` in single-repository remote sessions; project threads and multi-repository sessions run no hook, so the start check in `AGENTS.md` calls it by hand. The environment's own setup script (apt libraries for the engines, the network hosts) is the user's to paste: its text is in that script's head.

- The `agent` key of `settings.json` may not load in the cloud, and repo `allow` rules do not apply there (`deny` and `ask` do): read `agents/orchestrator.md`, and expect a prompt for `npm run check`.
- Push (D226, amending D191): a session pushes its own `claude/…` branch and opens a pull request into main with auto-merge on; GitHub merges it when `static` and `lane` pass (`.github/CLAUDE.md`). Never a push to main, a tag (the proxy refuses them), a merge by hand or `--no-verify`.
- Gate with `node scripts/stack.mjs batch --no-tag` as the branch's last code commit: `lane` reads its record, and `.github/workflows/green-tag.yml` tags it once the pull request merges.
- Local-only inputs, absent in the cloud: artifact publishing, the user's `v<version>` tag and the kept copies of green batches (`/publish` needs them). Ask for them; do not guess.
- A check whose tool is missing reports NOT RUN, never pass; say which engine did not run.
- Locally, run `git pull` before editing, so cloud work is not overwritten or forked.
