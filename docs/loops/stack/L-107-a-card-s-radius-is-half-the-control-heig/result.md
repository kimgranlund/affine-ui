# L-107: a card's radius is half the control height; a dialog's one margin more

Status: maintained.

## Built

- `tokens/radius/radius.css` and manifest: `--surface-radius` = `calc(var(--control-height) / 2)` (line `2F - 13`: 7, 15, 31px at 10, 14, 22px); `--dialog-radius` = `calc(var(--surface-radius) + var(--corner-factor) * var(--margin))` (line `3F - 22`: 8, 20, 44px). `--corner-factor` keeps its meaning as the step a dialog adds. Comments, summary, rules, notes and guidance reworded. Both lines are integer lines in F, so whole at every whole size.
- Headless fallbacks in the kit's stylesheets moved to the new values at 16px (19px, 26px): surface `1.0625em` to `1.1875em` (trigger, composer, command, video, empty, alert, toast, preview, card, hover card, popover; story's `calc(17em / 14)` to `calc(19em / 14)`), dialog `1.5em` to `1.625em` (block dialog, pattern dialog, card).
- `kit/test/geometry.test.js` line 29: the card's radius 13 to 15 (outside the listed files; the one pinned number).
- The tests named in the brief read `--surface-radius` and `--dialog-radius` from the tokens; none needed an edit.

## Picks

- The fallback ratios (19/16, 26/16) are the exact values at F = 16 (H = 38, M = 7).
- No component's choice of token changed.

## Left (other layers' files)

- `docs/model.md`: line 53 ("card r + M · dialog r + 2M. At 14px: 3, 8, 13, 18" becomes surface H / 2, dialog H / 2 + M: 3, 8, 15, 20); table rows 134 and 135 (surface-radius 17 to 19, `1.0625em` to `1.1875em`; dialog-radius 24 to 26, `1.5em` to `1.625em`).
- `site/stories/nesting.mjs` line 14: formula text "surface r + M · dialog r + 2M" is now false.
- `scripts/token-schema.mjs`: no change needed beyond the guided names (they still exist).
- The new em fallbacks in kit/blocks/command and kit/blocks/composer ride in L-103's and L-115's commits, which were in flight when this layer was built.
