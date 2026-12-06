# L-186: D111: a text control's inset is exactly H / 4

Status: record.

Asked, in these words: "Exactly H / 4"

Scope: `kit/components/input`, `kit/components/number`, `kit/components/textarea`, `kit/components/select`, `kit/components/combobox`, `kit/components/date-picker`, `kit/components/field`, `kit/components/text-field`, `kit/test`, `docs/model.md`, `site/news.mjs`.

## What to build (D111, the user's "Exactly H / 4", 2026-12-06)

A text control's empty end, the inset of its text from the box's outer edge, becomes exactly H / 4 (F − 6.5): 3.5, 7.5 and 15.5px at 10, 14 and 22px, where it is H / 2 today (`--_input-end-width: calc(H / 2 − B)` in `kit/components/input/input.css`, and the like in the others). It is a half pixel by the user's word: the third named exception to "Do not round" (root `CLAUDE.md`, `docs/decisions.md` D111). Do not round it, and do not substitute the radius F − 6.

- Input, number, textarea, select, combo box and date picker change together: each empty end is H / 4 − B inside the border, so text sits H / 4 from the outer edge. An end with an icon, chevron or button stays a square H cell.
- `ui-field`'s label and help line take the same inset (`--_field-label-padding-inline`, today H / 2), so label, text and help stay on one line. Its em fallback is an exact ratio at F = 16.
- Unchanged: `ui-button`'s empty end (`--end-empty-share`, H / 2), option and menu-item rows, the OTP. Say in `result.md` if a select's or combo box's list rows were lined up with the box's text and now are not.
- Placeholders and carets follow the text (the L-176 to L-184 placeholder float and caret tests must stay green).
- Tests: a geometry test reads the text's start (and the label's and help's) at H / 4 from the box's edge at 10, 14 and 22px in three engines, ltr and rtl, red on the old CSS. Any test or check line that holds these ends whole, or at H / 2, is updated to D111 and says so; if a check line refuses half pixels in a component generally, make the exception exactly these ends, named by D111, with a fixture.
- `docs/model.md` states the new inset; `site/news.mjs` gets an entry for the next version (breaking: a text control's text moves out by H / 4).
- Manifest, class and stylesheet change together; read `kit/CLAUDE.md` first.
- Look at the input sheet and a form on the site in Chromium at 14px with a screenshot; name what you could not look at.

Gate: `node scripts/stack.mjs done L-186 --only input,number,textarea,select,combobox,date-picker,field,text-field,caret-placeholder` (adjust to the tests that exist). Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
