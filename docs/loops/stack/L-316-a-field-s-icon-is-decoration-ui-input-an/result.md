# L-316 result

Where: in `ui-icon` (`icon.js`), not in the controls. One rule covers every text control and any icon a page writes.

Before: the host had no role and no name, and its drawn glyph was already aria-hidden, so an icon built from a registered or fetched name was ignored by the accessibility tree. Exposed: an author's own svg inside the icon without aria-hidden, and an `aria-label` on the host (a name on a role-less element). Nothing said the host was decoration.
After: the host writes `aria-hidden="true"` on itself unless it or something inside has `aria-label`, `aria-labelledby` or `title`, or the page wrote its own `aria-hidden` (never overwritten; only its own write is removed, and follows later changes by a MutationObserver). A named icon stays exposed (no role added: a pick, not confirmed; a role of img on a named icon is not built).

Manifests: field (hidden layout sentence, new example "Work email" with `envelope-simple`, registered in `demo/icons.js`), input, number, combobox icon parts, icon `a11y.name`. The date picker's manifest takes no icon, so unchanged. No new props.

Tests (`kit/test/input.test.js`, `kit/test/field.test.js`): hidden in input, number, combo box and date picker; name is the label's text; named icon exposed; own aria-hidden kept; gaining and losing a name.
Mutations (snapshot copies, `check.mjs --only input,field`), red in chromium, firefox and webkit each: hiding removed (both tests); `named` forced false (named icon exposed, both tests); `own` forced false (page's aria-hidden, field test).
Ran: `stack.mjs test L-316 --only input,field,number,combobox,date-picker,icon,pages`: 1385 passes, green (WebKit ran, session unlocked).
Not run: a real accessibility tree read (tests read `aria-hidden`); the full check. Validator rule: none needed, `field-needs-label` already refuses an icon-only field. Pick: the conformance gate and `npm run build` were not run here.
