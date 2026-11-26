# L-065: The taxonomy (D80): role families, a surface ladder with relative fills, closed axes and their ties, word rules

Status: record.

Why: D80 (`docs/decisions.md`), the user's choice of the hybrid in `docs/loops/q29-theme/taxonomy.md` (read it whole: the inventory's problems, the survey, option C with A's fields and the word rules). It comes before the elevation and materials layers (L-061, L-062), which name relief kinds, elevation steps and roles on top of it. Not asked by the user in these words beyond D80: the orchestrator's plan of it.

Scope: `tokens` (the colour manifest and stylesheet, `tokens/manifest.ts`, the levels and radius groups where a tie lives); `kit` (the surfaces' stylesheets and manifests, `kit/manifest.ts`, `kit/CLAUDE.md`); `scripts/lib.mjs`, `scripts/check.mjs`, `scripts/token-schema.mjs`, `scripts/site-check.mjs`, `scripts/CLAUDE.md`; `site`, `demo`, `jig` where a surface's markup or a role name is used; `docs/vocabulary.json`, `docs/model.md`; the root `CLAUDE.md` (a word rule, within its budget). A file outside it: stop and report a plan defect.

## What to build

1. **Role families.** Every colour role gets `family` (ground, text, line, accent, status, state), a closed list in `tokens/manifest.ts`; `check` holds every role to one. Settle `hover` and `track` (both neutral 4): one role per job, or say why both stay.
2. **The surface ladder.** Five signed rungs, by the user's choice (D81): `under-2`, `under-1`, `mid`, `over-1`, `over-2`, under darker and over lighter in both schemes (massimo-v4's mapping is light [4,3,2,1,white-ish] and dark [1,2,3,4,5] of the neutral scale: read `massimo-v4/packages/ui/src/color-roles.ts` and choose the steps from this kit's source, saying each), each a neutral step per scheme by the Radix step table (backgrounds 1 and 2, component grounds 3 to 5), as colour roles of family `ground`. Each surface sets `--fill`, `--fill-up`, `--fill-down` for what sits in it, declared on the surface itself (a `var()` resolves where it is declared). `--color-paper` and `--color-bench` stay as aliases of the two rungs that equal today's values until the 0.34.0 bump (D71), with a note saying so.
3. **The ties, held by `check`:** each container level names its rung and its edge role (in the levels manifest or a table `check` reads); each surface in the kit (card, dialog, drawer, popover, menu, list popups, tooltip, hover card, toast, alert, empty, item, sidebar, the index stage) paints the rung its level names, with today's look kept where the reading does not change it, and every change from today listed in `result.md` (the inventory found popups on paper and cards on bench, the index inverted, `line` and `edge` split by an unwritten rule).
4. **The closed axes in manifest types:** role family, surface rung, container level (spacing only; Surface and Dialog distinct, `LayerManifest.level` aligned), relief (named so it collides with no other word: not `ground`, not `field`), elevation (named by height or by the part served, not "level"), material (the five, D77). Relief, elevation and material are declared here as types and lists only; L-061 and L-062 fill them.
5. **Word rules.** `docs/vocabulary.json`: one meaning per term; "layer" recorded in all its senses with compounds (token layer, kit layer, cascade layer, shadow layer; the work stack's layer only under `docs/loops/stack/`); "level" only for container levels; "tier" only for space tiers (fix the token stack's "three tiers" sentence); the four missing roles added; the stale "literals" sentence fixed. A `check` line holds a manifest's `what` and the entry files to the rules where a word can be found mechanically (a fixture each way), and says what it cannot.
6. **No box moves.** The geometry walks pass unchanged; only grounds and edges may change, each listed.

## Proof

- Each new check line has a fixture that fails first; say which.
- `npm run build`, `npm run check:static` and the targeted `--only` runs (the surfaces you touched, `site`, `pages`) exit 0; quote the pass counts and any `skip` or `stale`. The orchestrator runs the full check in the batch.
- Screenshots of the demo and a component sheet, light and dark, Chromium, before and after; read them and say every ground that changed.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. The peer repos `/Users/kimba/Projects/massimo-v4` and `/Users/kimba/Projects/nowind` may be read, never written. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, the rungs and every tie, every new sentence (D53), picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
