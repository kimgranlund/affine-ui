# L-296: the review of L-278 and L-279, its notes

Asked: the standing "Yes, build fixes" for the review of L-278 and L-279 (notes only), then "build L-296 while we wait" (2026-12-10).
Scope: `.claude/skills/build-loop/`, `.claude/agents/`, `.claude/CLAUDE.md`, `docs/loops/README.md`.

Read first: the review in `docs/STATE.md`, "The review of L-278 and L-279"; `scripts/stack.mjs`'s header (the truth for what each command does); `.claude/CLAUDE.md`; the four agents; `SKILL.md` and `briefs.md`; `docs/loops/README.md`. The measuring lines of `kit/core/CLAUDE.md` are done already: L-288 moved them to `.claude/rules/measured-states.md` and named `fit.js`; leave the rules alone.

## Do
1. **False sentences**, each made true against `scripts/stack.mjs` as it is today (L-291 added `snapshot --remove` and `--sweep`; `done` and `batch` sweep):
   - `SKILL.md`: `done` runs tests only with `--only`; the cycle includes `add` and `start`; "WebKit is refused" is true of `batch` only.
   - `reviewer.md`: a plan defect goes to the user and to the planner.
   - `builder.md`: its SHOTS-only and no-git lines against its snapshot copies (a builder runs no git by hand; `stack.mjs snapshot` and `snapshot --remove` are its git); it runs `node scripts/stack.mjs test <id>` as `stack.mjs`'s header says, not the static check in the tree.
   - `orchestrator.md`: its stack route says "a stack layer", never a bare "layer".
   - `.claude/CLAUDE.md`: no skill table reads report blocks: say what reads them, or drop the sentence.
   - `docs/loops/README.md`: what writes a stack layer's `result.md` (the builder), not `stack.mjs`.
2. **The brief templates** in `briefs.md` gain what the review found missing, each a short field: a stack layer's id; the tests `done --only` will run; whether a `result.md` is written and by whom; a fix layer's FINDING fields (file:line, what, evidence, the review's words); a reviewer's clone recipe (its own clone in the scratchpad at the commit, node_modules linked, every `cd` ending `|| exit 1`); no git write and no kill in the main checkout (kill only its own processes, by PID); which check to run. Keep within the budget (60 lines, 70 words a line): sharpen or merge before adding.
3. **Held by nothing** (from the review): the bare "layer" in the agents is held since L-288's word rules read `.claude/`? Check: if the word line reads the agents, say so in `result.md`; if not, say which line would and leave it (out of scope: the check modules).

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit, no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-296` copies; remove them with `snapshot --remove <path>`, never `--sweep --all`.
- Another builder (L-292: `scripts/probes/`, `scripts/CLAUDE.md`) works in this checkout; two reviewers run checks in their own clones: tell runs apart by working directory, kill only your own processes by PID.
- Scratch scripts: `l296-*`, every `cd` ending `|| exit 1`.
- Test: `node scripts/stack.mjs test L-296 --static`. Write `result.md` here: each sentence before and after, each brief field added.
