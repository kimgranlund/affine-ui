# Text padding: labels at the box's edge, buttons with the field's padding

Decision: D256 (Kim, 2026-12-29). The page was private (Affine Text Padding, round 1); its source and the answer are in `.worktrees/text-padding-draft/` on Kim's Mac until this lands.

## The record

- **Question:** "How much padding should sit around labels and text, and what should it line up with?"
- **Kim's words:** "I think right now we use too much margin/padding compensation", with two pictures, a button "Send invite" and an invalid "Work email" field at 14px text. The page's answer has no notes.
- **Chosen:** labels start at the edge of the box; buttons take the field's padding. Next: build.
- **Not chosen, moved by the page's one-pick rule:** labels in line with the text; a button's end of half its height; an end by the corner.
- **Decided alone, not confirmed:** size sm keeps half its height; an md button is never narrower than it is tall; an inline label keeps two margins before the control; `--control-end-empty-share` stays as a floor a theme may raise (0 by default), so Editorial's ends stay a whole H.
- **Depends on:** a box with a visible edge under the label. A borderless control's label would line up with nothing drawn.
- **Reopen when:** text looks tight in a pill's round end at 10 to 12px text, where the end is 2 to 6px.

## The cases

| # | Kind | Case | Expected | Held by |
|---|---|---|---|---|
| 1 | Ordinary, 16px (the page's start) | A labelled field with an error, and a text button | Label and error on the box's edge; the button's label 14px in, as the field's text | `field.test.js`, `button.test.js` |
| 2 | Sizes 10, 14, 22 | The same | Label at 0; button and field text 2, 10 and 26px in | the same, ltr and rtl |
| 3 | Crowded | A label and an error that wrap | Every line starts at the edge and ends inside the field | `field.test.js`, "a long label and a long error" |
| 4 | Ending | The far end of a button, with and without an end icon | 2M after text; H − B before an icon, unchanged | `button.test.js`, "a label that mixes text" |
| 5 | Not on the page, unconfirmed | One letter | As wide as it is tall, or wider; the letter centred | `button.test.js`, "never narrower" |
| 6 | Not on the page, unconfirmed | An inline label that fills its column | Ends 2M before the control | `field.test.js`, "a long label" |
| 7 | Not on the page, unconfirmed | A small button | Unchanged: 6, 10 and 18px | `button.test.js`, L-114's test |
| 8 | Not on the page | A theme that sets the ends | Editorial: a whole H; a share of 0.5: H / 2 | `button-theme-inputs.test.js` |
