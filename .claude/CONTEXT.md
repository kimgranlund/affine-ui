# .claude/ context

How to use and change what is in .claude/; what is there is in `.claude/INDEX.md`. The root `AGENTS.md` routes here: read this file before editing a file in .claude/.

## What loads when

- **Always, at session start:** the root `CLAUDE.md`, which imports `AGENTS.md`, this file and `docs/STATE.digest.md` (generated: the version, last green, register, Tracked and open stack layers; `docs/STATE.md` is read on demand, by part); the memory index, the skill listing and the agent descriptions. Another agent reads `AGENTS.md` alone.
- **On reading a file in a folder:** the file under `.claude/rules/` whose `paths:` globs match the file read, written or edited; dropped on compaction until a matching file is touched again. A folder's `CONTEXT.md` loads by nothing: `AGENTS.md`, "Where things are", routes an agent to read it before editing there (D230).
- **On use:** a skill's body when it is invoked, an agent's body when it is delegated to. A subagent gets the same entry files and loads rules as it reads, not the conversation; a brief names the `CONTEXT.md` files its task touches.
- A lesson about a kind of work goes in a rule whose `paths:` name the code it is about, not in the folder where the review sat; `npm run check` holds the rules to the entry-file budget.

## Consume

- **Run the loop:** `/build-loop <goal>`; the main session is the orchestrator. Each goal is a lane, owned by one agent, in `.claude/worktrees/lane-<slug>` on a branch `loop/<slug>`. Every step of the bookkeeping is `node scripts/loop.mjs`, never git by hand (`scripts/CONTEXT.md` lists the commands). The shared checkout is never switched.
- **The queue** is the branch `loop/next`, in `.claude/worktrees/next`. `start` makes a lane from it; `gate` builds, runs what `scripts/touched.mjs` plans against `loop/next` (D243), first waiting for the machine's load to fall when that runs browsers (D244), and commits only if it is green.
- **After a green `gate`** a lane reaches main by pull request (D226): push its tip as `HEAD:refs/heads/claude/<slug>`, never the `loop/*` branch, and turn on auto-merge (`.github/CONTEXT.md`). The lane's worktree then stays until the user agrees to the cleanup. A lane behind the queue runs `sync`, then gates again.
- **Before a `start`,** bring the queue up to main, since a merged pull request does not: `git -C .claude/worktrees/next merge --ff-only origin/main`, or, when that worktree does not exist, `git fetch origin main:loop/next`. `finish` (merge into `loop/next`, static check, remove the lane's worktree and branch) and `land` (move the local `main` to it) serve lanes that build on each other before a pull request.
- **What a lane writes:** its own files and `docs/loops/<slug>/result.md`, never a shared file (`docs/STATE.md`, `docs/decisions.md`, a registry, a guide at its budget). The orchestrator folds the result into those before the pull request; `scripts/loop.mjs` writes the lane's log. `checkpoint` commits a lane without a gate, for a review of work that is red on purpose; `finish` still needs a gate.
- **Review, by risk:** `review <slug>` makes a detached worktree at the lane's tip for the `reviewer`, and `reported` removes it. Findings go to a fix lane (named `…-fix`), each proven by a test that fails first, in Chromium unless the fault is one engine's (D238); a false sentence is fixed at once.
- **Published pages:** the generated files are not in git (D63); what is published is, in `artifacts/` (D213). When a build changes `site/dist/site.html`, `demo/dist/demo.html` or `jig/dist/jig.html`, `check` prints `stale`. `/publish` copies the green batch's page into `artifacts/`, writes its hash into `docs/registry.ts` and uploads from there (GitHub Pages follows the release tag, D205); the packages too.
- **Work the user is waiting on** runs as stack layers in the main checkout, the tree the dev server serves, through `node scripts/stack.mjs` (its header lists the commands; D48): `done` gates several together, `test <id>` checks one alone in a copy. A stack layer has a folder under `docs/loops/stack/`, a declared scope and one commit; two are active together only when their scopes do not overlap.
- **A stack layer's review:** `/review-cycle`. A `/code-review` finding is fixed inside the stack layer it reviews, before `done`, never as a new stack layer (D238). Quick and Standard work takes no stack layer: one commit, its message the record. **A new component:** `/add-component`.
- **A prototype, not a stack layer or a lane:** an idea not yet decided, or one the user asks to see before deciding, is a folder in `prototypes/` (`prototypes/CONTEXT.md`). It changes nothing in the system; once decided, the item is built as a stack layer or a lane.
- `batch` runs the full check on a clean snapshot of HEAD (the check builds first) and tags it `green-<n>`. It keeps the pages it checked in .green/green-<n>/ and prints each one's hash: publish only those. It is for a release or a publish, not each pull request (D237). Lanes remain for work the user is not waiting on.
- **In a Claude Code session on the web** (environment setup: `scripts/cloud-setup.sh`, Full network): build, `check`, stack layers and `batch` run; `batch` tags nothing (the proxy refuses a tag push) and `.github/workflows/green-tag.yml` tags the record's commit once `main` is pushed. Artifact pages (`/publish`) and the user's `v<version>` tag stay on the desktop.
- **A worktree for work that is no lane or stack layer** goes inside the repo: `.worktrees/<name>` on `claude/<name>`, made from the main checkout with `git worktree add .worktrees/<name> -b claude/<name> origin/main`, `node_modules` linked to the main checkout's (Kim, D252). Never beside the repo. The scripts keep theirs in `.claude/worktrees/`. Remove one only when it is clean and landed, at the user's word.
- **Use one agent alone:** ask for it by name, for example "have the reviewer look at the last commit". A new session finds open lanes with `git worktree list`.
- Agents and skills load when a session starts. After changing one, start a new session.

## Author

- **An agent carries a role, not the rules.** The rules are in the root `AGENTS.md`, the folder `CONTEXT.md` files and the manifests. An agent names those files; it does not copy from them. A rule then changes in one place.
- `planner`, `reviewer` and `context-engineer` are read-only: no `Edit` or `Write` in their `tools`. `npm run check` fails if they gain one.
- Every file path and `npm run` script an agent, the skill or this file names in backticks must exist. `npm run check` fails on one that does not, so rename a file and its mentions together.
- **Models** are pinned by alias (`model:`), so they follow upgrades: planner `opus`, builder `sonnet`, reviewer `fable`, context-engineer `opus`. The reviewer must be pinned and differ from the builder, or a review repeats the builder's blind spots; `npm run check` fails otherwise.
- **Effort** (`effort:`) is high for planner and reviewer, medium for the builder, which runs most often on the smallest task. Raise the builder's only if a real run shows it failing steps.
- **The loop is measured against one session doing all the work.** Goals run as lanes that share no file, each owned whole by one agent; the orchestrator is the merge queue, gates one lane at a time through `scripts/loop.mjs`, and never waits on a review. Change the design in the skill.
- **A reviewer's finding blocks only for broken behaviour, a check that cannot fail, or a regression**; a false sentence is a note the orchestrator fixes at once. Change that rule in `agents/reviewer.md` and the skill together.
- Each agent ends with a fixed report block. The orchestrator reads those blocks and acts on them; no table or script parses them, so a changed block needs no other file.
- A new kind of work or risk needs a row in one of the skill's tables.
- When a decision changes how work is checked or reaches main, search every agent, skill and folder guide for the old command in the same change, because D226, D237 and D238 each left it standing in files the change did not open.

## Cloud sessions

The user works here in Claude Code cloud sessions too (D190, D191, 2026-12-13). A `SessionStart` hook in `.claude/settings.json` runs `scripts/cloud-setup.sh` in single-repository remote sessions; project threads and multi-repository sessions run no hook, so the start check in the root `AGENTS.md` calls it by hand. The environment's own setup script (apt libraries for the engines, the network hosts) is the user's to paste: its text is in that script's head.

- The `agent` key of `settings.json` may not load in the cloud, and repo `allow` rules do not apply there (`deny` and `ask` do): read `agents/orchestrator.md`, and expect a prompt for `npm run check`.
- Push (D226, amending D191): a session pushes its own `claude/…` branch and opens a pull request into main with auto-merge on; GitHub merges it when `static` and `lane` pass (`.github/CONTEXT.md`). Never a push to main, a tag (the proxy refuses them), a merge by hand or `--no-verify`.
- No batch per pull request (D237): run `node scripts/touched.mjs`, the tests of what you touched. The full check runs nightly on main in a scheduled session; `batch --no-tag` is for a release or a publish.
- Local-only inputs, absent in the cloud: artifact publishing, the user's `v<version>` tag and the kept copies of green batches (`/publish` needs them). Ask for them; do not guess.
- A check whose tool is missing reports NOT RUN, never pass; say which engine did not run.
- Locally, run `git pull` before editing, so cloud work is not overwritten or forked.

## Facts

Operating facts that fit no other file, while the project's memory is off: one line each, with its source and date. A rule goes in an entry file or `docs/decisions.md`, where work stands in `docs/STATE.md`; past fifteen lines, move one to its home. Check them before a thread resolves.

- The site, demo, jig, Roadmap and Agent System pages live in the AFFINE project since 2026-12-18 (green-172, PR 32): `/publish` updates them at their `docs/registry.ts` links. The snapshot pages and the Runs board still belong to the AFFINE-UI project and answer "not found" from here: a publish of one makes a new page and changes its `url` in the same commit (checked 2026-12-18).
- Fable has a monthly spend limit (a review was refused on 2026-12-18, the API's 429). Use it sparingly, for the one independent review of deep work and open forks; while it is refused, review with a model other than the builder's.
- Chromium (159) tries five `position-try-fallbacks` entries at most; a sixth is never tried (measured 2026-12-18, L-516, D236).
- The design plugin's skills (`/design:fill-worksheet`, `/design:explore-variants`, the `ui-*` skills) load from the account, not the repo: without the plugin, the rules that name them cannot be followed (the handoff of 2026-12-17).
- In a cloud session only `gh api` (REST) reaches GitHub; `gh pr` and GraphQL are refused (the session's GitHub notes, 2026-12-17).
