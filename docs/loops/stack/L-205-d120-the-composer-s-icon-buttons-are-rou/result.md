# L-205 result

Status: record.

D120: every icon-only button in the composer's bar is round. One rule, `block-composer > [data-part="bar"] > ui-button:state(icon-start):state(icon-end)`: `aspect-ratio: 1`, `min-width: 0`, `--block-composer-round-radius` (50%). It reaches add, dictate, send, voice and a page's own icon button; model (label, caret at the end only) and effort (label) keep their shape. Pick, wrong: the rule also matched a button with a label between two icons (both states are set then) and squashed it to a circle; the button does tell an icon-only one (`:has(> ui-icon:only-of-type)`, button.css ~105). Fixed in L-210: the rule joins that test.

D121: the typed text and placeholder sit 2.5M from the outer edge at start, end and top: `--block-composer-text-inset` is M (was M / 2), on the box's 1.5M padding. Buttons stay at 1.5M. Under Glass 5, 15, 35px at 10, 14, 22px text; under the default theme 2.5, 12.5, 32.5px, fractional (D121 names it).

Test (`kit/test/block-composer.test.js`, geometry, 10/14/22px, default and Glass): add, dictate, voice and an inserted page-made icon button are square with a 50% radius; model and effort wider than tall; text 2.5M in at start, end and top. Red before in three engines (add's corner 4px where 50%; text at 2M), green after (`check --only block-composer`, no FAIL).

Concentric corner report (not changed, the user's): the box's corner is control radius + 1.5M today; concentric with a round button would be H / 2 + 1.5M. 14px: default today 15.5, concentric 22.5 (H 30, M 5); Glass today 23, concentric 25 (under its theme file at 10px the corner is 11 and a round button is already concentric: 11 and 11) (H 32, M 6; both measured). At 10 and 22px derived from H = 4F - 26 and M = F - 9 (Glass +2 each), not measured: default 10px today 5.5, concentric 8.5; Glass 11 vs 11; default 22px 35.5 vs 50.5; Glass 43 vs 53.

Screenshots (`shots/`, demo composer, Chromium, 1280 and 380px, default and Glass), read: text starts visibly further in than the + button; the primary voice button is a circle; quiet icon buttons have no ground, so their roundness shows only in hover/focus; at 380px the model label shortens as before, nothing overlaps.

News sentence: the composer's icon-only buttons are all round, and its text sits 2.5M from the edge.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **Round icon buttons and the text at 2.5M (L-205, D120, D121, 2026-12-08, the user's comments on the demo's composer).** Every icon-only button in the composer's bar is round (one rule on `ui-button:state(icon-start):state(icon-end)`; its review found this also squashes a labelled button with two icons to an H circle, see below); the typed text and placeholder sit 2.5M from the edge (`--block-composer-text-inset` is M), the buttons at 1.5M. Red before in three engines. Not changed, for the user: the corner, concentric with a control-radius button since L-203; concentric with a round one (H / 2 + 1.5M) it would be 22.5px at 14px text in the default theme where 15.5, 25 under Glass where 23 (14px measured, 10 and 22px derived; at 10px Glass is already concentric, 11 and 11).
