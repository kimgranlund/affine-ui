# L-288: path-scoped rules, and the headless intent stated

Asked: "yes, queue L-288" (the headless restructure session's findings, relayed), then "start L-291 and L-288 in parallel" (2026-12-10).
Scope: `.claude/rules/` (new), `.claude/CLAUDE.md`, `CLAUDE.md`, `kit/CLAUDE.md`, `kit/core/CLAUDE.md`, `docs/decisions.md` (D23's wording only), `scripts/check/entry-files.mjs`, `scripts/check/vocabulary.mjs`, `scripts/check/records.mjs`.

## Why
`kit/core/CLAUDE.md` (L-279) holds twelve learnings about stateful behaviour, each from a failed review. A nested `CLAUDE.md` loads only when a file in its folder is read, and none of the faults behind those lines were under `kit/core/`: they were in `kit/components/text-field/`, `button/`, `date-picker/`, `upload/` and `kit/blocks/composer/`. So the lessons do not reach the work they are about. The review of L-278 and L-279 (in `docs/STATE.md`) also found: the measuring section should name `kit/core/fit.js` (D129) and drop "allow its zoom rounding" (L-216 dropped it); the pointer at `kit/CLAUDE.md:6` is held by nothing.

## Do
1. Move those learnings to `.claude/rules/<topic>.md` files whose frontmatter `paths:` globs match the code each is about (at least `kit/components/**`, `kit/blocks/**`, `kit/core/**`, `kit/test/**`). One home: `kit/core/CLAUDE.md` keeps only what is about core itself, or goes. Confirm from Claude Code's documentation how `.claude/rules/` and `paths:` load (when the agent reads a matching file) and quote the source in `result.md`; if it is not supported as assumed, stop and say so.
2. Apply the review's corrections to the moved lines (name `fit.js` and its `lengths()`, no verdict without a box; drop "allow its zoom rounding"; the WebKit `offset*` line as the review wrote it).
3. The check: the entry-file budget (60 lines, 70 words), the backticked-path rule, the register-id rule and the word rules read `.claude/rules/*.md` too, each red under a mutation (a 61st line, a missing path, an unknown Q id, a bare "layer").
4. The root `CLAUDE.md`, "Rules that always apply": the headless intent as one rule: no barrel files; importing a component's class registers nothing, its define file registers its tag; a page loads what it uses (tree-shakeable). Within the 60-line budget (merge or sharpen to fit).
5. `docs/decisions.md` D23: add "tree-shakeable" to its wording and its rejected options (system colours, a 14px reference), which today are only in `docs/loops/headless-kit/questions.md`. Edit D23's row only.
6. `.claude/CLAUDE.md`: an index of what loads when (root `CLAUDE.md` always; folder `CLAUDE.md` on reading a file there; `.claude/rules/` by `paths:`; agents and skills at session start), within its budget.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit, no git write. Mutate only in `node scripts/stack.mjs snapshot L-288` copies; leave them for the orchestrator. Scratch scripts: `l288-*`, every `cd` ending `|| exit 1`.
- Builders of L-304 (scripts, packages, README) and L-291 (`scripts/stack.mjs`, `scripts/check/agents.mjs`, the builder agent and briefs) work in the same checkout: touch none of their files. A check line you need in another module: stop and say which.
- Test: `node scripts/stack.mjs test L-288 --static`. Write `result.md` here: the rule files and their paths, the source on how rules load, each mutation and its red line, what did not run.
