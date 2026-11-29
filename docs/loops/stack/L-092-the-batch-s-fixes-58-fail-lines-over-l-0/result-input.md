# L-092, group 3: the input, the field and the jig's P5

Status: record.

## Fixed

- **A nested check box in an input** (`kit/components/input/input.css`). The input added `--input-switch-margin` (half of what the mark leaves of the slot) to the check box's margins, but the check box's own box is already a slot with its mark centred in it, so the centring was counted twice: the mark sat M + 2 × inset from the end where the test wants M + inset (2 for 1.5 at 10px, 8 for 6.5 at 14px). A switch or check box of size lg had no end rule at all, so it sat at the border (1px) where the test wants M; at 10px M = B hid it, and the test's `eq` stopped at the first size. Now both take one margin on each side and one border less at the outer edge when last, and a switch md or sm adds its own centring at the end. A probe of all six (tag, size) pairs at 10, 14 and 22px: every top and end distance is M + (S − mark) / 2. The `--input-switch-margin` and `--input-switch-sm-margin` notes in `input.manifest.ts` now say the check box takes none.
- **The field's label and help line up with the input's text, H / 2 in (D86): the field's inset changed, not only the rule.** `--field-label-padding-inline` defaults to `calc(var(--control-height, calc(38em / 14)) / 2)` (it was `--text-edge`, 2M), in `field.css` and `field.manifest.ts`; `--text-edge` is gone from the field's `tokens`. A new test in `kit/test/field.test.js`, "the label and the help start where the input's text starts, H / 2 in, at 10, 14 and 22px", was red first (`expected [7,7,7], got [7,2,2]`). The inline label's end padding, which shares the property, is now H / 2 (15px at 14px, the test's expectation changed from 10px).
- **The jig's rule P5** (`kit/blocks/jig/jig.js`): its measure changed too, since no kit change that honours D85 can put a prefix at 2M. A text affix's content sits one margin from the outer edge (D85's row for text), and the help starts at half a control height. The rule's text now says so.

## Not fixed here, the cause elsewhere

- **`--input-button-margin-inline`, `--input-button-cell-width`, `--input-button-radius`** reach and restyle a nested `ui-button size="sm"` (a probe at 14px, set on the input and on an ancestor: the text button's margin 5 to 3px, the icon button's width 29 to 40px, its end corner 7 to 9px). The FAIL is that no reach case holds a nested button: `input` is `FROZEN`, so its manifest examples add no case, and `EXTRA.input` in `kit/test/cases.js` (not this group's file) has none. The case to add there, which `npm run validate` passes with no error or advice:
  `{ name: 'extra · a nested button with text and an icon button', html: '<ui-input name="k" aria-label="Site"><span data-part="text"></span><ui-button size="sm">Go</ui-button><ui-button size="sm" aria-label="Clear"><ui-icon name="x" size="sm"></ui-icon></ui-button></ui-input>' }`

## Found

- In the jig's sample the help sits under a field whose input starts with a prefix ("http://", at M), so it lines up with neither the prefix nor the text after it; it lines up with every input whose start is empty. Every input in the jig's card has a start affix.
- `ui-textarea` still sets its text at `--text-edge` less the border (2M), so a help under a textarea no longer lines up with its text (5px off at 14px). Not this group's file.
- Pick, not confirmed: the label moves with the help (one property), so a stacked label, the input's text and the help start on one line, 5px further in than before at every size.

Shots (Chromium, Firefox, WebKit): `shots/fields-10-14-22-<engine>.png` (three fields at 10, 14 and 22px), `shots/jig-layout-card-1280-<engine>.png`. Read in Chromium: label, text and help on one line at each size; the check box centred in its end cell.

## Check

`node scripts/check.mjs --only input,field,pages`: exit 1, 685 passes, no skip. The nested switch and check box line, the new field line, the inline field line and "no jig rule fails" at 10, 14 and 22px pass in Chromium, Firefox and WebKit (77 browser passes each). Left red: the two `--input-button-*` reach lines in each engine (the case belongs in `kit/test/cases.js`, above), and `site: each page's title, h1, …` on `/materials` specimens, not this group's.
