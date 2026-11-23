# popup-fix result

Files: `kit/core/popup.js`, `kit/test/popup-anchor.test.js`.

1. Release guard: a test with two popups on one anchor releases the first twice. With `if (done) return;` deleted it fails in all three engines; with it, green.
2. `toggleTo` now waits one microtask (`await null`) and stops waiting when the popup is not in the asked state or has lost its `popover` attribute. A show or hide followed by `removeAttribute('popover')` in the same task settles (to undefined); without the attribute check only Firefox fails, as the reviewer measured. A show then hide in one task also settles at the microtask, not at the coalesced toggle.
8. The spy now covers anchor, show, hide, show and onToggle, and records scroll, scrollend and resize listeners, rAF, and Resize, Mutation, Intersection and Performance observers. A fault of each kind added to `anchorPopup` fails the test in three engines.
9. The waits for already-in-state, cancelled show, show+hide and the removed attribute run through `raceTimer(…, 1000)`: with the early return or the stop removed, the named test fails in about 4 s, not at the 60 s bound.
Header: the six sentences were corrected as briefed, and the microtask rule is stated.

Checked: `npm run build`, `check.mjs --only popup,popup-anchor` green in three engines, red once per fault above.
