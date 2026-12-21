# L-048: Guidance on the small, tiers, shell and grid tokens

Status: record.

Why: stage G of `docs/loops/schema-stages/plan.md`, answered by D53 (`docs/decisions.md`): new guidance sentences are drafted by builders and stand unless the user objects. `docs/STATE.md` ("The token stack") records that `small`, `tiers`, `shell` and `grid` have layers only, while type, colour and thirteen geometry and motion tokens carry `TokenGuide` entries (`what`, `use`, `avoid`, `scales`). A consumer reading `kit/catalog.md` or a token sheet on the site gets no sentence for `--grid-gutter`, `--shell-measure`, a mark size or a tier. Not asked by the user in these words: the orchestrator's pick of the next decided stage under the standing goal.

Scope: `tokens/{small,tiers,shell,grid}/*.manifest.ts`; `tokens/CLAUDE.md`; `scripts/token-schema.mjs` and `scripts/check.mjs` only if a new check line is needed; `site` only if a token sheet does not show guidance it should. A file outside it: stop and report a plan defect.

## What to build

1. **Guidance.** Every public token of the four groups gets a `TokenGuide` entry (group tokens that are read together into one entry, as the existing groups do): `what` (one sentence), `use` (one to three), `scales` ('F', 'viewport', 'fixed' or 'none'), and an `avoid` with `instead` where a neighbouring token is the usual mistake (a page margin read where the gutter is meant; the large mark where a control's default, medium, is meant). Draft from what the kit and the site actually read (the "Read by" lists in `kit/catalog.md`, `docs/model.md`, the decisions D33, D35, D36, D41 cite), never from the name alone.
2. **True to the values.** Each `scales` value is what the token's formula does (a line in F is 'F'; the grid's column count is 'none'); a sentence that names a number gives the formula, not a pixel value at one size.
3. **Shown.** The guidance prints in `kit/catalog.md` (generated) and on each token sheet of the site as it does for control and colour; if it does not, make it.
4. List every new sentence in `result.md` for the user (D53).

## Proof

- `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count and any `skip` or `stale`.
- The existing guidance checks (`scripts/token-schema.mjs`) hold the new entries; if a field of yours is not held by any line, say so, or add a line with a fixture that fails first.
- One token sheet (grid) read in a browser screenshot, Chromium is enough.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, every new sentence, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
