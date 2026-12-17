# Handoff

Status: record of 2026-12-17, waits for the next session to pick the work up.

For a new Claude Code projects session, possibly on another account, that has this repository and nothing else: no project chat, no project instructions, no project files, no memory. Read this file once, then the root `CLAUDE.md` (which imports `AGENTS.md`, `.claude/CONTEXT.md` and `docs/STATE.digest.md`). Where this file and the repo's own files differ, the repo's files win; this one is a snapshot.

## Start

1. Run the start check in the root `AGENTS.md`: confirm `node_modules` and the three Playwright engines launch, else `bash scripts/cloud-setup.sh`, and name any engine that did not launch.
2. `npm run build`, then `npm run check` (full) or `npm run check:static` (no browser). Read every `skip` and `stale` line.
3. Read `docs/STATE.md` by part, never whole (its sections: Works, Not verified, Open decisions, Known gaps, Published pages, Next with Tracked).
4. Paste the "Working rules" below into the new project's instructions, so every thread gets them.

## Where it stands (2026-12-17)

- **Version 0.46.0, released.** The five npm packages (tokens, icons, kit, catalog, compose) are published by `.github/workflows/publish.yml` from the `v0.46.0` tag; GitHub Pages deployed from it. `main` is at 284f7fa (PR 23, the release record).
- **Last full check:** `green-166`, 11,529 passes (Chromium 3,597, Firefox 3,596, WebKit 3,594), 0 FAIL, on Linux.
- **Ids in use:** the newest stack layer is L-488, the newest decision D231. A branch that merges `main` and collides renumbers its own (D227).
- **No stack layers active or queued**, and the register of open decisions is empty.
- **Main by pull request (D226) is live:** the ruleset "main" (pull requests, `static` and `lane` required) is active, auto-merge is allowed, and the labels `human-ok`, `needs-human` and `stale` exist.
- **Published pages:** the site, demo, jig, Roadmap and Agent System were republished from `green-166`; their links and hashes are in `docs/registry.ts`, their bytes in `artifacts/`. They live in the claude.ai project "AFFINE-UI" on the original account. A session on another account cannot republish to those links: a publish there makes new pages, so update each row's `url` in `docs/registry.ts` in the same change.

## Open, in the order to take it up

1. **PR 22, parked as a draft** (branch `claude/claude-md-import-check-1797531598`, `needs-human`). One check line in `scripts/check/entry-files.mjs`: the test that the root `CLAUDE.md` imports `AGENTS.md` now ignores fenced and commented lines, with seven fixtures. `static` passes; `lane` fails because the branch has no green batch yet. To land it: run `node scripts/stack.mjs batch --no-tag` on the branch as its last commit, get one Fable review (Fable's limit was reached until 2026-12-23), then Kim adds `human-ok` (deep lane: it changes `scripts/check/`) and it leaves draft. PRs 20 and 21 are closed and superseded.
2. **Compose: one JS call for several commands (D228).** The CLI and the MCP door run a line of several commands (`a ; b`) as one transaction and one undo; `compose/api.js` has no such call, so a program makes the calls in turn, each its own transaction. Deep lane (the Compose kernel). Open with it: the real-agent runs and evals the Compose API spec leaves out.
3. **Unconfirmed builder picks:** D228 (the API takes the rows' own names, so `in` is `parent`) and D229 ("compose line" as the term). Ask Kim to confirm or change each, as a decision card.
4. **A person's eye on screen.** The kit has been looked at only by agents, headless (the three-engine pass of 2026-12-15; its 258 images were in the old project's files, not in the repo). Still owed: real browsers, Firefox's failed submit in a real Firefox, real Safari ("Not verified" in `docs/STATE.md`).
5. **Linux WebKit's site form** (Known gaps): after a refused submit, the empty email field takes no `beforeinput`; skipped on Linux in `scripts/site-check.mjs`, maybe a real `ui-input` fault.
6. **Engine bugs to watch:** Firefox https://bugzilla.mozilla.org/show_bug.cgi?id=2105683 (L-408) and WebKit https://bugs.webkit.org/show_bug.cgi?id=336176 (L-403). A fix lets L-403's skip and L-408's workaround go.
7. **Outside this repo:** the design plugin's `ui-geometry` skill still describes the old model (radius F − 3, no type roles, tiers or row gap); its overhaul onto this model is planned, not started. kimgranlund/nonoun-work#111 is open and kept (Kim expects a plugin update to resolve it).
8. **The rest of the backlog** is in `docs/STATE.md`: "Known gaps" (parity feature gaps such as an indeterminate checkbox, multiple select, a range date picker, a two-thumb slider) and "Next, in the order I would do them".

## Working rules (the project instructions of the AFFINE-UI project, as of 2026-12-17)

Affine UI (kimgranlund/affine-ui): light-DOM custom elements, tokens, Compose command kernel. The repo's entry files (the root CLAUDE.md and AGENTS.md, which route to each folder's INDEX.md and CONTEXT.md) say how the code must be; these lines say how threads work together.

Start every cloud session with the root CLAUDE.md start check (scripts/cloud-setup.sh); name any engine that didn't launch. Read docs/STATE.md by part, never whole.

Threads: one goal each, titled by it; work that drifts into another folder's goal gets a new thread. At most 3 build threads at once, and no two share a stack layer's scope. A thread ends in a merged PR, a published artifact or a recorded decision, says what is still open, and is resolved when nothing waits on it.

Lanes (the PR's "Lane:" line; the smallest that fits; one re-plan, and stalled twice means ask):

- Quick: at most 3 files (a record, copy, a one-file fix). No plan, no review.
- Standard: one component, module or record set. A three-line plan, a stack layer, a green batch.
- Deep: architecture, open decisions, .github/, the stack/gate/check scripts, tokens/, kit/core/, the Compose kernel, package manifests. A written plan, one Fable review, and Kim's human-ok label.

Landing work (D226, D227):

- Work as stack layers via node scripts/stack.mjs, never git by hand. Each fault is shown red first, and each new check must fail under a mutation.
- A PR that changes more than records ends with node scripts/stack.mjs batch --no-tag's record on the commit it checked; only records after it.
- Push your own claude/ branch, open a PR into main from the template, then turn on auto-merge yourself (merge method "merge"). GitHub merges when static and lane pass. Never push main, tag, merge by hand, npm publish, add human-ok, or use --no-verify. Don't edit .claude/settings.json permissions.
- When lane holds a PR, act on its "held:" lines. On a conflict with main: merge main in, renumber with stack.mjs sync once it exists, batch again. A PR open 48 hours is merged, closed or split.
- Before ending: npm run build and npm run check exit 0 (read every skip and stale line), update docs/STATE.md, run node scripts/state-digest.mjs.

Models: Haiku 5.5 (low) for quick work, digests and sorting asks; Sonnet 5.5 (medium) for standard builds; Opus 5.5 (high) for deep builds, the stack and gate scripts, and engine bugs; Fable 5.2 (high) for the one independent review of deep work and for open forks, never routine edits.

Record decisions in docs/decisions.md. Ask for open choices with /design:fill-worksheet or decision cards, with the recommendation first. Explore design directions with /design:explore-variants, on affine-ui parts. Any input needed from Kim is asked as an A/B/C choice (a decision card), never an open question.

Artifacts: pages live in artifacts/<id>/ and docs/registry.ts. Publishing into this project is allowed. Keep the Runs, Roadmap, Agent System and Components pages current.

Desktop only: the v<version> tag, social preview upload, and deleting branches.

Secrets: never open .env or .env.example. \*\_API_KEY variables (e.g. AFFINE_ANTHROPIC_API_KEY) are for app runtime only, read server-side. Never use them for development calls, and never put them in a page.

READMEs: bare-specifier and CDN examples, never node_modules paths (nowind-ui is the model).

Report check results separately from what still needs Kim.

## What the new session lacks

- **The old project's files** (check logs, the screenshot pass, the Chat and Canvas and open-items worksheets, the geometry-overhaul probes): they stayed in the AFFINE-UI project. What a decision needed from them is already in `docs/decisions.md` or a `result.md` under `docs/loops/`.
- **The design plugin's skills** (`/design:fill-worksheet`, `/design:explore-variants`, the `ui-*` skills) load from the account, not the repo; install the plugin on the new account, or the rules that name them cannot be followed.
- **The repo's own skills and agents** (`.claude/skills/`, `.claude/agents/`) come with the clone.
