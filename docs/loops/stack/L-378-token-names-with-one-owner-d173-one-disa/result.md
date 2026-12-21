# L-378 result

Status: record.

**D185, D187: every token starts `--<group id>-`**, but `--F` (named in the check line). 418 tokens: 326 renamed, 92 kept. `tokens/renames.json` is the whole old to new map (326 rows); `check` reads it, so an old name in any source under tokens, kit, site, demo, jig, scripts, prototypes, examples or packages is refused with its new name. `site/news.mjs` (what a release said then) and `tokens/renames.json` are the two files it does not read.

**Moved first** (D187): `--font-body`, `--font-display` from color to type (`--type-font-body`, `--type-font-display`; they now build into `tokens.geometry.css`, `declaredIn` is `type.css`); `--page-margin`, `--page-factor` from levels to the page group (same names). Group ids `grid` to `page`, `shell` to `layout`.

**Names a hand shortened** (a prefix repeating a word), 44, all in `tokens/renames.json`: `--text-*` to `--type-*` (19, `--text-floor` to `--type-floor`); `--control-radius`, `--surface-radius`, `--dialog-radius`, `--nested-radius`, `--surface-radius-factor` to `--radius-control`, `-surface`, `-dialog`, `-nested`, `-surface-factor`; `--tier` to `--tiers-base`, `--tier-<x>` to `--tiers-<x>` (6); `--shell-*` to `--layout-*` (8); `--grid-*` to `--page-*` (6). No new name collides with a token, an old name or a component's public name (scripted).

**D176:** `--control-disabled-opacity` (0.45) in the control group; 19 stylesheets read `var(--<id>-disabled-opacity, var(--control-disabled-opacity, 0.45))` (the token's value as its fallback, as the check requires of every token read). **D181:** `tokens/popup/` holds the three popup tokens. The two stale channels are gone.

**Checks:** the retired-name line reads the map (14 fixtures, 5 new); a line holds the map to the tokens (no old name a token, every new one is, none shared); the T1 line (every token has its group's id, no group id is a component's or a shell's) with its fixture line, six cases.

**Proof** (Chromium, F = 14 and 16, light and dark, five material scopes): 418 tokens, 8,360 cells, each read through `var()` as the substituted text and as width, colour, shadow, opacity, background, duration and face; the old tree's values equal the new tree's by the map in every cell (0 differ). Only `--relief-recessed-ground` is empty everywhere, before and after.

**Moves I made on judgement, and questions, not moved:** `--text-edge` (control group, now `--control-text-edge`) is a text length in the control group; `--nested-height` sits in `small` (a control inside a control, not a mark or a switch); `--focus-ring` and the three fills stay in color; the palette families (`--violet-9`, tokens.palettes.css) are in no manifest and keep their names; `--font-mono` is in no group and keeps its name beside `--F`.

**Breaking for a page (0.43.0 news):** every renamed token; `groups/grid.css` and `groups/shell.css` of `@affine-ui/tokens` are `groups/page.css` and `groups/layout.css`, a new `groups/popup.css`; the fonts leave `tokens.color.css` for `tokens.geometry.css`; the DTCG key is the name less its group's id (`color.accent-4`, `control.height`; `dtcgKey` in `scripts/build/dtcg.mjs`); the paths of colour steps and `control.F` are what they were; saved jig change sets and a theme-bin input name the old constants.

**The jig's golden** (`kit/test/block-jig.test.js`, `PANEL_SNAPSHOT`): the full diff was two lines, `o-surface-padding` to `o-levels-surface-padding` (the dial's id is its token's name); the `/group/name` paths of the dials, which a saved change set holds, did not move.

**Check:** the full run (three engines, WebKit run) had three FAILs, all that golden; after it `--only block-jig` is green (787 passes) and `--static` is green (654 passes). The full run is not repeated after the two-line edit.

**Entry files:** root `CLAUDE.md` line 53 renamed in place (60 lines still); the retired-name line now also reads the root `CLAUDE.md`, `README.md`, `llms.txt`, `.claude/agents|rules|skills` and docs/model.md, lineage.md, code-rubric.md, language-rubric.md (two in-memory fixtures). docs/decisions.md, STATE.md and loops/ stay as history.
