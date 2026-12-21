# L-197: The review of L-194: captions true on the nesting story under a tier

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `site`, `scripts/site-check.mjs`.

## What to build (the review of L-194, recorded in docs/STATE.md; D114)

1. `site/site.js` (~182) skips only `/stories/three-tiers`. On `/stories/nesting` the specimen holds a `ui-tier` that adds its own step, so under a tier the captions are false ("Content, 18px text (Brand)" drawn at 20px). Make every caption on every page true under each tier: either compute the drawn size of a specimen holding its own `ui-tier`, or leave such specimens untiered with their captions unchanged (state the pick). Extend the Tier line to visit every route (or every route with a specimen holding a tier or a size in its caption) and read caption against drawn size; red before on the nesting story.
2. `scope.classList.remove('tier-content', 'tier-brand')` (~186) is held by nothing: after switching back to Product, read `--tier` (1) on a specimen; red with the line deleted.
3. L-194's `result.md`: its "Built, not gated" opening is false (it was gated, WebKit owed then; green-82 ran WebKit).
Gate: `node scripts/stack.mjs done L-197 --only site`. Two other builders work at once (L-196 on tokens, calendar, sheet, scripts/check.mjs, lib.mjs; L-198 on menu, listbox, select, combobox, kit/test/flush.test.js): do not touch those. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
