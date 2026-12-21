# L-129: A theme sets the card's corner

Status: done.

The user's answer to Q30 (2026-12-01): "Yes", so a theme may set the card's corner.

## Built

- `--surface-radius-factor` is a new constant in `tokens/radius/` (stylesheet and manifest), default `0.5`. `--surface-radius` is now `calc(var(--surface-radius-factor) * var(--control-height))`. The dialog stays surface + `--corner-factor` × M. Its line stays 2F − 13, and its guidance and rules name the factor. It shares the `factor` guidance entry with the slope and the corner step. The name follows `<token>-factor`, as `--row-gap-factor`, `--field-gap-factor` and `--grid-gutter-factor` do. It does not clash with the levels group's `--surface-factor`, which is padding.
- Square and Dense sets `--surface-radius-factor: 0` and keeps `--corner-factor: 0`. Its cards, popovers, alerts, toasts and dialogs are square, 0 + 0. Its sentence, its file comment and its corner-step reason were rewritten.
- Editorial keeps the default and is not changed (see "Plan defect" below). The sentence and the `--radius-offset` reason now say why. Soft and Roomy's corner-step reason no longer says the card's corner is not an input.
- The other files that name the card's corner:
  - `docs/model.md` (Radius) states the factor, its whole-pixel limit and the two themes.
  - The nesting story's corner sentence was false since D89 ("each step out adds one margin to r") and is corrected. A paragraph now names both factors.
  - The jig has a dial "Card corner ƒ" (0 to 1, step 0.5), and its Card and Dialog read-outs give the right formulas. They had read "radius + corner step × margin" since D89.
- The whole-pixel rule, in the notes, the guidance, the model and the jig hint: share × H must be whole at every size. At Affine's H, 4F − 26, that means a multiple of 0.5. A theme with another H, such as Glass (16, 32, 64), has other whole shares.

## Proof

- `kit/test/theme-corners.test.js` (in `suite.js`) loads the theme files on the root. At 10, 14 and 22px it measures a card, a card at level dialog and the dialog pattern under four themes:
  - Affine: 7, 15, 31 / 8, 20, 44
  - Square and Dense: 0 / 0
  - Editorial: unchanged
  - Soft and Roomy: 9, 17, 33 / 15, 31, 63
- On today's CSS the test was red for Square and Dense in Chromium, Firefox and WebKit (got 7, 13, 29). After the change it is green in all three.
- Affine is unchanged:
  - `tokens/tokens.geometry.css` differs only in the comment, the new constant and the formula.
  - The live demo read with the old and the new geometry file (the old served by a route): every element's box and four corner radii at 10, 14 and 22px. 4,581 readings differ in 0 places in each of the three engines. A mutant old file (H / 3) gives 138 differences, so the comparison bites.
  - Chromium screenshots of the card, dialog and alert sheets and the shell page are byte-identical before and after. The built demo's screenshot differs between two runs of the same tree (it animates), so it proves nothing.
- `node scripts/check.mjs`, the whole check, run again on the final tree, exits 0 with no FAIL and no skip line: 8,176 passes (Chromium 2,571, Firefox 2,570, WebKit 2,569), WebKit done at 334.6 s.
- Whole pixels: 0 × H is 0. The theme wholeness line passes.
- The jig, probed in Chromium on the built page: the dial is there, and ArrowDown takes it from 0.5 to 0. The canvas card's corner goes from 15px to 0px. The change set records `/surface/radius-factor` 0.5 to 0, with home `tokens/radius/radius.css --surface-radius-factor`. No page error.

## Seen

Screenshots are in `shots/`: the Themes tab's bento under Square and Dense, Editorial and Affine, light and dark, 3x, in Chromium and Firefox (12 images). I read the eight of Square and Dense and Editorial.
- Under Square and Dense the card and the dialog are square around square controls in both schemes and both engines. The site's own frame around the bento stays round, since it is the site's chrome and is not in the theme.
- Editorial is as before: 15px cards and 20px dialogs around 3px controls.

## Plan defect: Editorial

H = 4F − 26 is even, so k × H is whole at every size only when k is a multiple of 0.5. Any share between 0 and 0.5 is fractional: H / 4 is F − 6.5.
- The concentric corner r + M = 3 + (F − 9) = F − 6 (4, 8, 16px) is no share of H. It is 0.286, 0.267 and 0.258 of H at 10, 14 and 22px.
- In this contract the only whole values are 0 (square cards, M dialogs: 1, 5, 13px) and 0.5 (today).
- So Editorial is unchanged. Two ways out, the user's to pick:
  1. Editorial takes 0: square cards, dialogs M.
  2. The formula gains an offset term, for example surface = k × H + j × (r + M), so Editorial can be r + M. That is a second constant, a widening this layer did not make.

## Picks, not confirmed

- The name `--surface-radius-factor`.
- The jig dial's range (0 to 1) and step (0.5, the whole steps).
- `--surface-radius` reaches every surface: under Square and Dense, the popover, hover card, toast, alert, empty, preview, video, the composer box, the command palette, the trigger panel and the story's code block are square too.

## Left

- The composer's manifest note says its nested controls are concentric inside the surface radius. At 0 they are not concentric, but square inside square.
- A theme's sentence on the site comes from the theme file, so it changed with it.
- `tokens/CLAUDE.md`, "Change a constant", step 4: why goes in `docs/decisions.md`. This layer may not write there. It is the orchestrator's: Q30 answered "Yes", recorded as this constant.
- `kit/blocks/command/command.manifest.ts`: the note on `--block-command-radius` calls the surface radius "a control's and a margin", which has been false since D89. Out of this layer's edits; not changed.
- `docs/vocabulary.json`, the level term: "the radius group adds a corner step per level out". Out of scope (docs/), the orchestrator's to fix.
- At radius 0 the rim gradient of a card or dialog (`--relief-floating-blend` × radius) has no blend. That is read from the CSS and was not seen. It would show under Square and Dense only if a lit material is picked in Settings, as it already does on that theme's controls.
