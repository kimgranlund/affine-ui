# Text padding: labels at the box's edge, buttons with the field's padding

Decision: D256 (Kim, 2026-12-29). The page was private (Affine Text Padding, round 1); its source and the answer are in `.worktrees/text-padding-draft/` on Kim's Mac until this lands.

## The record

- **Question:** "How much padding should sit around labels and text, and what should it line up with?"
- **Kim's words:** "I think right now we use too much margin/padding compensation", with two pictures, a button "Send invite" and an invalid "Work email" field at 14px text. The page's answer has no notes.
- **Chosen:** labels start at the edge of the box; buttons take the field's padding. Next: build.
- **Not chosen, moved by the page's one-pick rule:** labels in line with the text; a button's end of half its height; an end by the corner.
- **Asked at hand-over:** small buttons under 14px text. Kim: "Never wider than normal". Half their height, or two margins when that is less.
- **Decided alone, not confirmed:** an md button is never narrower than it is tall; an inline label keeps two margins before the control; `--control-end-empty-share` stays as a floor a theme may raise (0 by default), so Editorial's ends stay a whole H.
- **Depends on:** a box with a visible edge under the label. A borderless control's label would line up with nothing drawn.
- **Reopen when:** text looks tight in a button's end at 10 to 12px text, where it is 2 to 6px, or 2px at all three sizes under the theme Square and Dense.

## The cases

| # | Kind | Case | Expected | Held by |
|---|---|---|---|---|
| 1 | Ordinary, 16px (the page's start) | A labelled field with an error, and a text button | Label and error on the box's edge; the button's label 14px in, as the field's text | `field.test.js`, `button.test.js` |
| 2 | Sizes 10, 14, 22 | The same | Label at 0; button and field text 2, 10 and 26px in | the same, ltr and rtl |
| 3 | Crowded | A label and an error that wrap | Every line starts at the edge and ends inside the field | `field.test.js`, "a long label and a long error" |
| 4 | Ending | The far end of a button, with and without an end icon | 2M after text; H − B before an icon, unchanged | `button.test.js`, "a label that mixes text" |
| 5 | Not on the page, unconfirmed | One letter | As wide as it is tall, or wider; the letter centred | `button.test.js`, "never narrower" |
| 6 | Not on the page, unconfirmed | An inline label that fills its column | Ends 2M before the control | `field.test.js`, "a long label" |
| 7 | Not on the page, Kim's answer | A small button | 2, 6, 10, 12 and 18px at 10, 12, 14, 16 and 22px text: never wider than a normal button's | `button.test.js`, "a small button's end" and L-114's test |
| 8 | Not on the page | A theme that sets the ends | Editorial: a whole H; a share of 0.5: H / 2 | `button-theme-inputs.test.js` |

## The review

Read by a second model (the `reviewer`) before the pull request: two regressions from the least width, each fixed with a test seen red in three engines first. An icon button in a `ui-join` was 1px too wide with its icon on a half pixel; the jig drew a one-letter button narrower than the real one. The least width is not for one icon alone, and the jig centres a short label as the button does. Its notes on wording are fixed too.
