# L-015 result: the stories Colour by role and Three tiers

Status: record.

The user's words: "how would you create a showcase site for AffineUI ? keep building on this system." The showcase plan (`docs/loops/showcase/result.md`) named the two stories; this layer builds them in `site/` and holds them in `scripts/site-check.mjs`. Nothing under `kit/`, `tokens/` or `docs/` but this file was changed.

## What each story shows

**`#/stories/colour-by-role`, Colour by role.** Four parts.
- *Roles*: a table of the thirteen `--color-*` roles (the colour manifest's guidance entries of kind `role`, in its order). Each row: a swatch, the light step, the dark step, the role's `use` sentence. The steps come from each constant's default at build time (`stepOf` in `site/pages.mjs`): an alias is printed as "neutral 2" or "accent 9". A literal is printed by its note's source ("red 11") or as written ("white").
- *Contrast*: the 24 pairs of the manifest's `contrast` list. Each row: the pair, its kind and threshold, and the APCA Lc in light and in dark, computed at build time with `scripts/contrast.mjs` (`lc`, `resolve`, `threshold`). The last column is where a pair is under, with its `known` question or decision ("light and dark, open under Q3", "dark, accepted under D26"), or "not listed as known" if a pair measured under without a listing (none does today). Lc prints to two places, so ink on tint in dark reads 74.97, not 75.0. The four text roles are each drawn on paper and on bench.
- *Rule levels*: every pattern property whose note starts "Rule level N, <where>:" (three today: sheet 2, index 3 and 4), with its level, property, role (a swatch drawing the role as the border) and where.
- *Do and do not*: one pair in the story pattern's `pair` part. Do not is the primary button's ground read from `--accent-9`; Do is the line as `kit/components/button/button.css` holds it, character for character.

**`#/stories/three-tiers`, Three tiers.** Two parts.
- *One block*: three specimens at 14px, each the same `ui-tier tier="{tier}"` > `ui-stack gap="section"` holding a display line, a body paragraph and a primary button. The tiers come from `ui-tier`'s `tier` values. The captions ("Content, 16px text") are computed from the tiers group. Under the specimens is a table of seven tokens (`--tier`, `--text-body`, `--text-display`, `--section-gap`, `--page-margin`, `--surface-padding`, `--control-height`) in each tier. Each figure comes from the formulas (`tokenValues`, which now takes overrides; `inTier` sets F plus the tier's text step and `--tier` to its multiplier).
- *What it changes*: three sentences. The display size, the section gap and the page margin read `--tier` in full. Surface padding reads `--tier-inner`. `--control-height` reads no tier and moves only through the text step.

## How the swatches are drawn

A swatch is a `span.badge` restyled inline through its public properties only (`--pattern-badge-bg`, `-fg`, `-border-color`), each set to `var(--color-…)`. There is no length and no colour literal, and no pattern or `site.css` rule was added. How a role is drawn is derived from the contrast list (`swatchStyle`):
- a role that is some pair's ground is drawn as that ground, under the first text measured on it, or ink, edged in the edge role;
- any other role is drawn as its first pair: as text on its ground, or as a border on its ground.

A text or focus swatch is edged in the line role, so it is a box on any ground; before that, ink on paper drew no box.

The badge holds only the short name ("paper"), so the cell can wrap at 400px. A pair's cell is the badge of its foreground, then "on" and the ground in code.

## What I could not draw

- **The focus ring.** `--focus-ring` is a whole outline value (`2px solid …`), and no badge property can draw it. Its two contrast rows show the ground alone, and the Contrast part says so.

## Checks added (`scripts/site-check.mjs`)

- **New tables.** `HEADS` and `SPAN_TWIN` have rows for `roles`, `contrast`, `rule-levels` and `tiers`, and `expected()` derives their rows a second time. The second derivation reads the steps through its own parser (`stepIn`); the Lc comes from `contrast.mjs` as the check's own contrast lines do.
- **Tier figures.** These are `null` in `expected()`. The browser walk now reads each `td[data-probe]` as its token inside a `ui-tier` of that tier, in a `.scope` of the printed size, within 1/64px. A static line fails if a tier figure is blank or not a number.
- **Pair codes.** The pair's two codes are in the page's expected codes, in order.
- **CSS samples, a new rule in the story line.** A css sample with `from` must be that file's text. Every `--name` a css sample reads must be declared: a token, a property in any manifest, or a private name in the file the sample or its pair's Do quotes. `every-length`'s `--control-height` sample now carries `from: 'tokens/control/control.css'`. A fixture (a misspelt token, a misquote, and a tier specimen that fails the validator once per tier: 5 problems) shows the rule bites.
- **Validator.** Each tier specimen passes the validator. The tier specimens are in `markupSamples`, so the formatter line holds them.
- **Grid walk.** Both stories are in `GRID_PAGES`.

## Picks (mine, not the user's)

- **Every sentence of both stories.** Each is my wording of what the manifests or formulas hold:
  - the two summaries;
  - the ledes "A role names what a colour is for. The colour manifest says which step each one points at in light and in dark." and "The same display line, paragraph and button in each of the three tiers, in scopes of one text size.";
  - "A role is the token `--color-` and its name: `paper` below is `--color-paper`.";
  - the swatch paragraph, the two contrast paragraphs and the rule-levels paragraph;
  - the Do and do not lede ("`npm run check` fails on a kit stylesheet that reads a colour alias or a scale step.");
  - the three paragraphs of "What it changes";
  - the specimen's words "Plan", "The same three elements." and "Start".
- **Text size.** The specimens are at 14px. The tier figures are at that size, not at the page's Settings text size.
- **Tokens.** The seven tokens of the tier table, and the column spans (roles 3/1/1/5 beside, 4/2/2/4 folded; contrast 3/2/1/1/3 and 4/2/2/2/2; rule levels 1/4/2/3 and 2/4/4/2; tiers 4/2/2/2 and 6/2/2/2).
- **Layout.** Kind and threshold share one column ("body, 75"), and Lc prints to two places.
- **Imports.** `site/pages.mjs` imports `scripts/contrast.mjs`; the layer lines allow it.
- **The grid walk, a change to an existing check.** In `textRect` in `scripts/site-check.mjs`, a `span.badge`'s text now starts at the badge's border box, as a control's does: its edge sits on the column line and its label is padded inside it. This holds only while every badge is a visible box, which is why the text swatches are edged in the line role.
- **`site/CLAUDE.md`.** Its line on colour now names the swatches, and one line lists the new blocks.

## Found

- **The site's colour rule.** The swatches set colour inline in the site's markup, through a pattern's public properties: a second place after the bar, by role. `site/CLAUDE.md` now says so.
- **Temporary files.** Two scripts for screenshots and measures were written into `scripts/` (so `playwright` resolves) and removed at once.
- **The roles' `use` sentences print records words.** For quiet and faint, the sentence includes "A pick of docs/loops/site-faults, not the user's name or step." It is the manifest's sentence.
- **"Not listed as known" is never printed today.** If a pair falls under without a `known` entry, the static contrast check fails first.
- **The display line.** It is a `p.ty.t-display`, not an `h1`: the page keeps one h1.
- **Narrow widths.** At 400px each table is at the index pattern's least width and scrolls in its body, as designed.

## Checks run

All checks ran after the last source edit, on the tree as left.

- **The probe bites.** I added 1 to `--section-gap` in `inTier`, which made `node scripts/check.mjs --only site` fail. The figure line failed in Chromium, Firefox and WebKit: "printed 21, the token is 20" in each tier. The mutation was then restored.
- **The grid walk's badge rule.** In the walk (`textRect`), the text of a `span.badge` now starts at the badge's edge, as a button's does. Before that, all 280 swatch cells failed because their label sits one badge padding in.
- **`npm run build`.** Built every file.
- **`node scripts/check.mjs --static`.** Exit 0: 391 passes, 0 FAIL, 0 skip, one `stale` (the site).
- **`node scripts/check.mjs --only site`.** Exit 0, 0 FAIL, 0 skip, one `stale` (the site).
- **`npm run check`.** Exit 0, "all checks passed": 6630 passes (Chromium 2080, Firefox 2079, WebKit 2079), 0 FAIL, 0 skip. The one `stale` is the site, whose new hash is `5c0378c7a70b83f9`. It is not republished and `docs/registry.ts` is not touched.

## Not verified

- **Screenshots.** Chromium only (scratchpad `L-015/`, cleared by a reboot). In the final state I read Colour by role at 400 (light), 1280 (dark) and 2000 (light), and Three tiers at 820 (light). Before the last fix (the line edge on text swatches) I read Colour by role at 820 (light) and 400 (dark), and Three tiers at 400 (light), 1280 (dark) and 2000 (light). The other shots of the sixteen were taken and not read. Firefox and WebKit were not looked at.
- **Swatch styles.** Nothing holds a swatch's inline style to its row's token. It rests on "is current" and on the screenshots.
- **The tier probe.** It reads a fresh `ui-tier` appended to `body`, not the specimens drawn inside the story's content-tier scope.
- **The swatches in forced colours.**
- **Setting text size.** The figures under the Settings text size are not shown: the specimens pin 14px.
- **Reading by a person.** No one but the builder has read the sentences.
