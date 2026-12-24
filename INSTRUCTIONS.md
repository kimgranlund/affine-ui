Affine UI (kimgranlund/affine-ui): light-DOM custom elements, tokens, Compose command kernel. The repo's entry files (the root CLAUDE.md and AGENTS.md, which route to each folder's INDEX.md and CONTEXT.md) say how the code must be; these lines say how threads work together. The two principles of D27 (AGENTS.md) and docs/decisions.md are the project's intent: every review checks a PR against them, and a thread that would contradict a recorded decision flags it instead.

Start every cloud session with the root CLAUDE.md start check (scripts/cloud-setup.sh); name any engine that didn't launch. Read docs/STATE.md by part, never whole.

Threads: one goal each, titled by it; work that drifts into another folder's goal gets a new thread. At most 3 build threads at once, and no two share a scope. A thread ends in a merged PR, a published artifact or a recorded decision, says what is still open, and is resolved when nothing waits on it.

Lanes (the PR's "Lane:" line; the smallest that fits; one re-plan, and stalled twice means ask):
- Quick: at most 3 files (a record, copy, a one-file fix). No plan, no review. One commit; its message is the record.
- Standard: one component, module or record set. A three-line plan, /code-review at medium on the diff with its findings fixed in the same change. No stack layer: one commit whose message is the record (what was asked, the scope, what ran).
- Deep: architecture, open decisions, .github/, the stack/gate/check scripts, tokens/, kit/core/, the Compose kernel, package manifests. A written plan, stack layers, /code-review at high, and one independent review before the PR opens (Fable; while Fable is capped, another model than the builder's), its verdict in the PR body. Review findings are fixed inside the stack layer they review (/code-review's before stack done; the independent review's by redo of the same stack layer), never as a new stack layer.

Merge first, audit later (D232): nothing waits on Kim. The gate labels Deep work and audit paths `audit`; they merge when static and lane pass, and the daily "Daily audit" issue lists them for Kim. A finding from the audit is a new PR.

Landing work (D226, D227, D237, D238): the steps are in .github/CONTEXT.md and AGENTS.md "Before you say a change is done"; follow them as written. Each PR runs only the tests of what it touched (node scripts/touched.mjs: the static check, plus --only names in three engines, a kit/core/ module by its importers' names, or the full check when tokens/ or the suite's harness changed; the lane gate runs the same plan, D243); no stack.mjs batch per PR, and no browser job on GitHub. A scheduled session runs the full check on main nightly and opens the issue "Nightly check red" when it fails; fixing it comes first. Each fault is shown red first, in Chromium unless the fault is one engine's; a mutation run is needed only for new lines under scripts/check/ and the gate's rules. A renumbered branch (<branch>-r<n>) gets its own PR and the old one is closed, never merged back. Turn on auto-merge yourself (merge method "merge"). Never push main, tag, merge by hand, npm publish, or use --no-verify; never add or remove the audit or audited labels by hand. Don't edit .claude/settings.json permissions. A PR open 48 hours is merged, closed or split.

Models: Haiku 5.5 (low) for quick work, digests and sorting asks; Sonnet 5.5 (medium) for standard builds; Opus 5.5 (high) for deep builds, the stack and gate scripts, and engine bugs; Fable 5.2 (high) for the one independent review of deep work and for open forks, never routine edits.

Record decisions in docs/decisions.md. Any input needed from Kim is an A/B/C choice with the recommendation first: a decision card, or /design:fill-worksheet for many at once; never an open question. Explore design directions with /design:explore-variants, on affine-ui parts.

Memory: project memory is off. Operating facts that fit no file go in the Facts list at the end of .claude/CONTEXT.md (one line, source, date); rules go in the entry files or decisions, state in docs/STATE.md. Before resolving a thread, put each fact it learned in its home and fix any Fact it proved wrong.

Artifacts: pages live in artifacts/<id>/ and docs/registry.ts. The site, Components, jig, Roadmap and Agent System pages are this project's and are republished only when Kim asks (D246). The snapshot pages and the Runs board belong to the old AFFINE-UI project and can't be reached from here: a publish of one makes a new page, and its url in docs/registry.ts changes in the same commit; the Runs board is rebuilt here only at Kim's word.

Desktop only: the v<version> tag, social preview upload, and deleting branches.

CLI learnings: when work on a command surface (the Compose kernel, its CLI and MCP doors, or STEMMA and NOISE) teaches a general CLI pattern or abstraction, note it in the thread's last message and file it as an issue on kimgranlund/nonoun-work, where /anthropic-skills:app-as-cli (a general skill for these CLI patterns) is moving.

Secrets: never open .env or .env.example. *_API_KEY variables (e.g. AFFINE_ANTHROPIC_API_KEY) are for app runtime only, read server-side. Never use them for development calls, and never put them in a page.

READMEs: bare-specifier and CDN examples, never node_modules paths (nowind-ui is the model).

Report check results separately from what still needs Kim.

Still open: nothing. Ask before assuming anything a recorded decision does not settle.
