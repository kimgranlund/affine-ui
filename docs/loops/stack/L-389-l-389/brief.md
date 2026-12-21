# L-389: Select and combobox lists open below when they fit (D186) and never cover the box under rtl or in Firefox's sheet (L-388's third review)

Status: record.

Asked, in these words: "the user, 2026-12-13: \"Below when it fits\" (D186), after L-388's third review failed"

Scope: `kit/components/select`, `kit/components/combobox`, `kit/test`, `kit/blocks/dialog`.
After: L-378.

From the third review of L-388 (2026-12-13, fail): (1) under dir="rtl" (select.css:88, inset placement) and in Firefox's sheet (ltr, block-dialog, 400x700) the list still covers its box, and an unmoved click, a 1px slip or a tap picks a row (select.js:506-518 picks on any release over a row): the list must not cover its box on any route, or a pointer-agnostic guard holds where CSS cannot; (2) D186: drop `position-try-order: most-height` (select.css:85, combobox.css:147); below when the whole list fits, flip-block when it fits only above, the side with more room, capped, only when neither fits; (3) WebKit at 1280x640 shows one row below where the old select showed the list above: D186's first two clauses fix it; (5) combobox.css:152 sentence "as the area slides it" reads "as the rtl insets slide it"; (6) the CSS-only rtl pin stays green in Firefox. Probes: scratchpad/rev-388-probes.
