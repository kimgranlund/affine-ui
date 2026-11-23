# L3 sheet recipe: result

Built: `kit/recipes/sheet/` (CSS and manifest), `kit/test/recipe-sheet.test.js` (14 tests per engine), a `pages` section in `kit/recipes/registry.ts`, `'recipe-sheet'` in `kit/test/suite.js`. No script, no media or container query, no shadow.

## Picked, the plan did not fix it
- Markup: `article.sheet` > `[data-part="head"]` (optional) and `[data-part="part"]` (many) > `[data-part="label"]` then `[data-part="body"]`. `[data-part="summary"]` anywhere takes `--recipe-sheet-summary-fg`; the plan named the property and not its target.
- The rule is a `border-top` on every direct child after the first (`> * + *`), so the head is ruled from the first part and nothing sits above the first child.
- The sheet has no inline padding and no width; the part's `100%` is the sheet's width, so the fold is the sheet's width. Part padding is block only.
- Label and body margins are 0 (a heading's default margin misaligned their tops). Row gap when folded is `--recipe-sheet-part-padding`; column gap is the gutter.
- The fold is exclusive: a part exactly one fold wide has its label above; one pixel wider, beside (the plan's proof asks for this).
- Fallbacks use `--shell-measure` for the measure (the plan's `--measure` does not exist).

## What the plan got wrong
- DESIGN 7's `(fold - 100%) * 999` is beside at exactly the fold (the term is 0) and, above it, is never more than 999px. Built as `clamp(label, (fold - 100% + 1px) * 99999, 100%)`, wrapped in `min(100%, ...)` so a container narrower than the label does not overflow. The `1px` is the exclusive edge, not a length of the system; 99999 holds up to a fold of 99999px (F near 1500).
- The `fold` property reads the private names, so a page that overrides label, gutter or measure moves the fold with them (tested). Setting `--recipe-sheet-fold` itself overrides that.

## Proof
- Tests at F = 10, 14, 22: label 4H, gutter a page margin, body one measure and no more at 3 folds wide; beside at fold + 1px, above at the fold, fold - 1px and half the fold, beside again; one rule between parts and none above the first, no shadow; at 380px a `max-content` table scrolls inside its body, sheet and page do not. Also light and dark, an ancestor's public properties (and the custom fold).
- Red once per group, then restored: body `max-width` removed (sizes), `+ 1px` removed (fold), `> * + *` to `> *` (rules), `overflow-x` visible (scroll). Each failed in the lines of its group.
