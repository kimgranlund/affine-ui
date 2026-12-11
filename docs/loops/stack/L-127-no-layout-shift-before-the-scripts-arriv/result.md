# L-127: No layout shift before the scripts arrive

Status: done.

Built: late scripts move no box but for 38 listed cases (`kit/test/preupgrade/`), the check in five documents and three engines. The field form's shift 0.0515 to 0; unmoved examples 120 to 275 of 290 (Firefox 273). Closed panels are not drawn before the script where scripting is on.

## Picks, not confirmed

- `icon.css` changed outside the plan.
- a lone-icon button is a flex box until upgrade.
- marks are reserved, not drawn.

## Left

- an icon between two words moves 13.4px at md and 17.6px at sm (it did not before step 5).
- if the script fails to load, closed panels stay hidden.
- a splitter value off its step, engines without typed `attr()`.
- the measurement that opened this (0.17) was a fault in the bench page: valid markup measured 0.0007.

## Settled

- The icon-between-words button's shift is accepted by the user (D91, 2026-12-01).

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **Loading:** late scripts move no box but for 32 listed cases (L-127, L-128; two textarea cases gone in L-176; `kit/test/preupgrade/`).
