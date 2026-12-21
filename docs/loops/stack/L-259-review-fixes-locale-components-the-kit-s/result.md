# L-259 result: review fixes, locale components

Status: record.

Built:
- Reconnect (blocking): the kit's memory of its own last write is a class field, not `connected()`'s closure: `date-picker.js` `#popupName`, `upload.js` `#clearWord`, `carousel.js` `#partNames`, `#named` and `#told` (`#named`, the slide's aria-label memory, had the same fault as the two the review named). After remove and append the element still renames, both into a provider and out of one.
- `calendar.js`: the prev and next names are written only to the kit's own (`data-created`) parts; an author's nameless part is named by its content.
- Two stray `*.manifest.ts-E` files deleted (`calendar`, `date-picker`; the deletion is staged by a `git rm --cached` run by mistake, not committed).
- `locale.js`: the observer takes `subtree`, and a record counts when its target is the host or a direct child, so a child script gaining or losing `data-part="phrases"` (or its `type`) is followed. The old host-only attribute filter was dead.
- `carousel.js` `items()` fallback reached by a test; the picker's comment now reads "The popup's name and the validation messages (locale.js)."
- Manifest: a counter-example for a plural category that is not text (`locale-phrases-json`).

Tests, each red alone under its mutation (Chromium and Firefox; WebKit owed, the screen is locked):
- reconnect (date picker, carousel, upload; born outside, moved in, table edited, moved out): red with the memory reset at each connect;
- calendar author part: red without the `data-created` skip;
- child script's `data-part` and the same-text read (`#seen`, by a counting reader): red without `subtree`, and red without the `#seen` guard;
- carousel `items()` fallback (slides with `aria-labelledby`, so the kit writes no label): red with the fallback emptied;
- plural clause: red with the clause gone, in the static check run in the main tree (the copy carries only the layer's scope, so `scripts/validate.mjs` cannot be mutated there).

Not built: the validator's "some non-script child" clause has no test. A manifest example cannot hold a `ui-locale` in a kit parent (its `accepts` advice fails an example), so it needs a fixture in `scripts/check.mjs` or `scripts/validate.mjs`, outside the scope.

Pick, not confirmed: the locale observer watches every descendant's `type` and `data-part`, filtered to direct children in its callback.
