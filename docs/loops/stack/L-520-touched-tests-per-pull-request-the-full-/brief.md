# L-520: Touched tests per pull request, the full check nightly; review findings fixed inside the stack layer (D237, D238)

Status: record.

Asked, in these words: "Touched tests, full nightly (each PR tests only what it changed; one full session check a day; no GitHub CI browser job) and Fix inside the layer (a /code-review finding fixed inside the layer before stack done; red-first in Chromium only unless engine-specific; mutation only for new lines under scripts/check/; Quick and Standard records in the commit message)"

Scope: `.github/workflows/lane.yml`, `.github/CONTEXT.md`, `.github/INDEX.md`, `.github/pull_request_template.md`, `scripts/lane-gate.mjs`, `scripts/test/lane-gate.test.mjs`, `scripts/check/agents.mjs`, `scripts/stack.mjs`, `scripts/CONTEXT.md`, `AGENTS.md`, `INSTRUCTIONS.md`, `.claude/CONTEXT.md`, `.claude/skills/review-cycle/SKILL.md`, `.claude/skills/build-loop/SKILL.md`, `.claude/skills/add-component/SKILL.md`, `.claude/agents/builder.md`, `docs/decisions.md`, `docs/STATE.md`.
