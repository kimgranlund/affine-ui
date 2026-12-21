# L-009 result: recipe to pattern, a prop's role to purpose, a11y.pattern to a11y.apgPattern

Status: record.

The user's words: "Confirm all three" (D45, 2026-11-23). Built mechanically in the main checkout at 0f0b7c1; behaviour unchanged.

## What was renamed

1. **recipe → pattern.** `git mv kit/recipes kit/patterns` and the 23 `kit/test/recipe-<id>.test.js` → `pattern-<id>.test.js`. A script replaced the substring "recipe" case by case (`recipe`, `Recipe`, `RECIPE` → `pattern`, `Pattern`, `PATTERN`), 2,174 replacements in the tracked files outside the history and the hand-edited ones: `RecipeManifest` → `PatternManifest`, `defineRecipe` → `definePattern`, the registry, `--recipe-<id>-*` and `--_recipe-<id>-*` → `--pattern-<id>-*` and `--_pattern-<id>-*`, the item keys and `--only` names `recipe-<id>` → `pattern-<id>`, a block's `uses.recipes` → `uses.patterns`, the catalog's keys, the site's routes (`#/recipes` → `#/patterns`) and tab ("Patterns"), the `./recipes/*` export → `./patterns/*`, check line text and every guide (`CLAUDE.md`, `kit/CLAUDE.md`, `kit/patterns/CLAUDE.md`, `kit/blocks/CLAUDE.md`, `scripts/CLAUDE.md`, `site/CLAUDE.md`, `tokens/CLAUDE.md`). `.claude/` holds no "recipe": nothing to rename there. No sentence put "pattern" beside an APG pattern after the replace (the five lines that held both words were read: two in the grid component, "the APG data grid … which a table pattern draws", and three in `scripts/check.mjs`, a fixture name and the vocabulary fixtures).
2. **`a11y.pattern` → `a11y.apgPattern`**, by site: the 24 objects and two `null`s in component manifests, `kit/manifest.ts` (field and doc comment), the conformance schema lines and fixtures in `scripts/check.mjs`, `scripts/lib.mjs` (the catalog's `a11y` pick, and its line "Pattern: [...]" now "APG pattern: [...]"), `kit/CLAUDE.md`. Left: `ui-input`'s `pattern` prop and `self.pattern`, `t.pattern` in the rename code.
3. **`Prop.role` → `Prop.purpose`**: the 180 values in manifests and seven in check fixtures (`role: "config"` and the like, quoted values only), `kit/manifest.ts` (field and the schema comment), `pr.role` and its key list and messages in `scripts/check.mjs` ("has no purpose", "has the purpose …"), the fixture helper `str()`, `scripts/lib.mjs` (catalog pick and line), `scripts/site-check.mjs`'s fixture prop. No ARIA role was touched (`a11y.role`, role attributes, the token guides' `kind: 'role'`, `--<id>-<role>` property name placeholders).

The generated files were not edited: `npm run build` wrote them. The catalog (`kit/catalog.json`, `kit/catalog.md`), `site/dist/site.html` and `demo/dist/demo.html` equal their versions before the layer with the same substitution applied to the old copy, byte for byte (compared before the version bump and the news entry, which change the site and the catalog after). The static check's output equals the old one under the same substitution, line by line and count by count (the layer counts inside lines included), but for the news count (3 to 4 entries), the three `stale` hashes, the vocabulary's `stale` line now a pass, and the vocabulary fixtures (25 to 31).

## Counts, before and after (scripts/rename-counts.mjs)

| Query | Before | After |
|---|---|---|
| recipe (the word) | 1,489 in 123 files | 65 |
| kit/recipes (the path) | 112 in 63 files | 4 |
| recipe-<id> | 762 in 73 files | 5 |
| RecipeManifest, defineRecipe | 60 in 28 files | 4 |
| a11y.pattern (objects) | 25 | 0 |
| a11y.pattern (the field named) | 33 | 14 |
| Prop.role (values) | 180 | 0 |
| Prop.role (code) | 3 | 0 |

The vocabulary's figures (1,391 and so on) were older than the tree; the "before" column is the recount at the start of this layer, and both columns are in `docs/vocabulary.json`.

## Every leftover, and why it stays

- `docs/decisions.md` (14 "recipe", 3 `kit/recipes`), `docs/page-structure.md` (6), everything under `docs/loops/`: history, left alone by the brief.
- `docs/STATE.md` (8): D45 told as history ("recipe to pattern"); L-011's run command `--only site,recipe-sheet,…` as it was run; Q11's pick `--recipe-<id>-*`, now followed by "(`--pattern-<id>-*` since L-009)"; the lane slugs `recipes-fix` and `page-recipes`. Every present-tense use became "pattern", the version line 0.33.0, `a11y.pattern` in the conformance gate line `a11y.apgPattern`.
- `kit/patterns/registry.ts` (8): the region markers `recipes-pages` and `recipes-rest`, lane slugs.
- `kit/test/pattern-*.test.js` (13, one each): the lane slugs `recipes-rest`, `recipes-pages` and `dialog-recipe` in the header comment, which name `docs/loops/` records.
- `scripts/check.mjs` (10): the vocabulary fixtures use the counter's query "recipe (the word)" by name.
- `scripts/rename-counts.mjs` (all four queries): they count the retired labels, as the vocabulary's done renames name them.
- `site/news.mjs` (2): the 0.33.0 entry says what was renamed ("recipes are patterns") and its source line names this folder.
- "a11y.pattern (the field named)", 14: `self.pattern` in `kit/components/input/input.js` (the input's own `pattern` prop, 2), `t.pattern` and `now.pattern` in `scripts/token-schema.mjs` (6) and the patterns in `scripts/rename-counts.mjs` (4), the news entry (1) and STATE's history of D45 (1). None is the APG field.

## The vocabulary's done state

`docs/vocabulary.json`: the three renames (`pattern`, `apg-pattern`, `purpose`) have `status: "done"`, `on: "L-009, 2026-11-23"`, and per touch `before` and `after` figures. `scripts/token-schema.mjs`: a rename is either "in use, to be renamed" with today's totals (recounted, as before) or "done" with `before.total` and `after.total`; a done one's query and pattern are still held against `scripts/rename-counts.mjs`, its figures are not recounted, so no `stale` line prints when history mentions the retired word. Six fixtures in `scripts/check.mjs` hold it: a done rename that is well formed, one with no `after`, one with figures but the old status, an unknown status, a done one whose figures are not the tree's (no drift), and a done one whose query the counter lacks. The `apg-pattern` term's hidden label is `a11y.pattern`; the `pattern` term keeps `recipe`, `purpose` keeps `prop role` and `role`. Schema fields: `PatternManifest`, `A11y.apgPattern`, `Prop.purpose`. Evidence paths moved to `kit/patterns/`. The alias term (`colour-alias`, under `semantic-layer`) had no rename block and needed nothing.

## Version

0.33.0 in `package.json` and `package-lock.json`, and a `site/news.mjs` entry: the renames, and L-006's removed `--button-icon-margin`, `--button-sm-icon-margin` and `--join-overlap`. The demo's "Mark sizes" card keeps its "22 Nov 2026 · 0.32.0": it dates that card's change, not the package.

## Picks, not confirmed

- The version 0.33.0, a minor bump for a breaking rename of public names (the package is below 1.0 and private).
- No alias or redirect for the old names: `./recipes/*`, `#/recipes/…`, `--recipe-<id>-*`, `uses.recipes`, `RecipeManifest`, `role` on a prop and `a11y.pattern` are gone outright, as the news says.
- The catalog's accessibility line reads "APG pattern: [name](url)" where it read "Pattern:".
- The demo's "Mark sizes" card keeps its literal 0.32.0, the version of that change.
- A done rename is not recounted (its counts are a record), its shape is `{ status: "done", from, to, on, touches: [{ query, pattern, before, after }] }`.
- The lane slugs in the registry's region markers and the test headers stay, since they name records.

## Check

- `npm run build`, then `node scripts/check.mjs --static`: exit 0, 386 passes, no FAIL, no skip; `stale` for the site, the demo and the jig (each republished page behind its source), and no vocabulary `stale` line. Run last after every edit of this layer.
- `npm run check`, full, once, before the last doc-only edits (the news sentence shortened, `scripts/CLAUDE.md`, the counter header, STATE's version line, this file): exit 1, 6,604 passes (chromium 2,073, firefox 2,072, webkit 2,072, the rest static), no skip, the same three `stale` lines, and three FAIL:
  - `FAIL  chromium: beforechange: every kit control with a static agent is in a family's agents` (and the same in firefox and webkit): "a tag whose class has a static agent and no rows family lists it: expected [], got ["ui-hover-card"]".
  - Not this layer's: L-006 (0f0b7c1) added `import '../components/hover-card/hover-card.define.js'` to the dialog test, which runs before `beforechange`, so the hover card is defined when that line looks. `--only beforechange` passed alone and `--only pattern-dialog,beforechange` failed in all three engines. The orchestrator then changed the line to count only a static agent with a `key` (its name now "every kit control whose static agent has a key is in a family's agents"); `--only pattern-dialog,beforechange` then passed in all three engines.
- `node scripts/check.mjs --only site` after the news sentence changed: exit 0, 462 passes, no FAIL, no skip, in three engines ("no site page scrolls sideways at 380px" among them).

## Not verified

- Screenshots in Chromium only (the live site at 320, 380 and 1280px: Home, Patterns, `#/patterns/dialog`, and the news row on Home at 380 and 1280px): the bar reads Affine, Components, Patterns, Blocks, Tokens, Stories, Settings, 0.33.0; at 1280 on one line; at 380 the tabs on one line of their own under the wordmark; at 320 "Stories" alone on a third line, as STATE already records for 320px before this layer. The 0.33.0 news row wraps at its words; at 380px its cell runs past the viewport's right edge in the element shot, as the table is wider than the screen there (the full run's line "no site page scrolls sideways at 380px" passed). No other engine was looked at.
- A page outside this repo that links `kit/recipes/…`, sets `--recipe-<id>-*` or imports `affine-ui/recipes/*` breaks; none is known.
