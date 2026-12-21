# L-146: The review of L-132 to L-138: a tracked label moves a lone icon

Status: record.

Asked, in these words: "Review L-132 to L-138"

Scope: `kit/components/button`, `kit/test/button-theme-inputs.test.js`, `tokens/themes/editorial.theme.ts`, `docs/model.md`, `kit/CLAUDE.md`.

## What to build

The review of L-132 to L-138 failed L-135 and L-138 on one fault:

FINDING  kit/components/button/button.css:75, fed by :58. A tracked label widens an icon-only button and pushes its glyph off centre: the button sets `text-indent: var(--_button-letter-spacing)`, and a lone icon is an inline box on the first line, so the indent moves it and widens the box. Since L-135 the tracking comes from `--label-tracking`, which Editorial sets (0.12em, L-138), so every icon-only button there is hit. Measured under Editorial, the same in three engines: md 31.67 × 30 at 14px text (30 × 30 with the inputs at their defaults), its glyph 0.84px off centre; 10px 15.19 × 14, 22px 64.63 × 62; sm 21.44 × 20 (20 × 20). Breaks the manifest's "one icon alone is the same square, centred" and "Do not round".
PROBES   /private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-132/probe-editorial.mjs (read only).
DONE     Under any label tracking, an icon-only button (md and sm) is the same square as with none, its glyph exactly on its centre, at 10, 14 and 22px; buttons with text keep today's tracked layout.
KEEP     Everything `kit/test/button-theme-inputs.test.js` holds today; the end-cell tests of the button (L-100, L-114, L-141).
TEST     A row in `kit/test/button-theme-inputs.test.js` with an icon-only md and sm button under a tracking, red on the current code, green after; show both runs.
NOTES    In the same files, from the review (fix each):
- `kit/components/button/button.manifest.ts` (about lines 57, 58, 88, 89): the end notes give fixed figures ("H less two borders", "half the height less the border"); name the shares: "an end cell, `--end-cell-share` × H less two borders, by default H less two borders, …", likewise `--end-empty-share`, and the sm pair.
- `tokens/themes/editorial.theme.ts` (the `--end-empty-share` reason): replace "a text-only button's label sits as far in as one beside an icon cell" with "an empty end is a whole H, a border further in than a label beside an icon cell, so a word in capitals has room (D94); the icon cell keeps 1".
- Nothing holds Editorial's buttons: add a row to the same test that loads Editorial's built theme file (as `kit/test/theme-corners.test.js` loads themes) and reads a text button's case, tracking and empty end, so deleting the theme's three constants turns it red.
- `docs/model.md` (about lines 40 to 48): the end table and "Tracking" line say nothing of the shares a theme may set or of `--label-case` and `--label-tracking` (D94); add them in the file's own style.
- `kit/CLAUDE.md`, Author, one line (the review's learning), within the budget (60 non-blank lines, 70 words a line; sharpen or merge one if at the budget): "When a component property becomes a token a theme or scope sets, measure every content shape its manifest names (text, icon and text, icon alone, sm) under it, because a property safe on the one element a page chose reaches all of them."
DO NOT   widen beyond these. A badge or kbd inside a button inheriting the capitals is a question for the user, not yours.

## How to finish

`node scripts/stack.mjs test L-146 --only button,button-theme-inputs,tokens` until green. Never `done`, `batch` or git. `result.md` beside this brief.

## Rules

Root `CLAUDE.md`, `kit/CLAUDE.md`. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not touch `docs/STATE.md`, `docs/decisions.md` or a registry. Another builder works on the popover, select and combobox (L-145) at the same time: touch nothing outside your scope.
