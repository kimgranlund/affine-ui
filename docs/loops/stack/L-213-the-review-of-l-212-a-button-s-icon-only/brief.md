# L-213: The review of L-212: a button's icon-only state, the bin's unreadable catalog, the package notes

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `kit/components/button`, `kit/blocks/composer`, `kit/test/button.test.js`, `kit/test/block-composer.test.js`, `kit/test/cases.js`, `scripts/check.mjs`, `scripts/lib.mjs`, `scripts/validate.mjs`, `docs/loops/stack/L-210-the-review-of-l-201-to-l-205-round-icon-`, `docs/loops/stack/L-212-the-review-of-l-210-and-l-211-a-hidden-s`.

## What to build

The review of L-212 (2026-12-08, at c1c94b21; recorded in `docs/STATE.md`). The user: "Yes, build fixes".

1. **Blocking (a plan defect of L-210 and L-212): an icon-only state on `ui-button`.** No selector can see what `kit/components/button/button.js` computes about its row (`mark()` ~86-96: a child hidden by `hidden`, a style, a class, `display: none`, or placed out of flow is out of the row). So a composer swap button whose other icon is hidden by a page rule (`[aria-pressed="false"] > .on, [aria-pressed="true"] > .off { display: none }`) is 58×30 with the control radius at rest and 30×30 once pressed, where it was round at L-205; and outside the composer `button.css` ~105-106 tests `:only-of-type`, so a plain button with a hidden second icon is 58×30 with its icon off centre.
   - The class sets a new custom state when its row is exactly one `ui-icon` (the name is yours to pick, e.g. `icon-only`; say it in `result.md`), in the same `mark()` pass and observer as `icon-start` and `icon-end`, updated on a live toggle.
   - `button.css`'s icon-alone rules read it in place of `:only-of-type`; keep a pre-script stand-in only where it is still right (`kit/CLAUDE.md`, "Before the script").
   - The composer's round rule reads it (`kit/blocks/composer/composer.css` ~45), with its comment.
   - The button manifest lists the state (its `states`), and the class, stylesheet and manifest agree (`check` compares them). If a FROZEN case in `kit/test/cases.js` needs it, add only what it needs.
   - Tests first, red today in three engines at 10, 14 and 22px: a plain button and a composer bar button with two icons, either hidden by `hidden`, a style, a class, an ancestor rule, `position: absolute` visually hidden and `position: fixed`, both orders, and after a live toggle: square and centred (round in the bar). Every labelled shape keeps its shape (label between two drawn icons; label beside one drawn and one hidden icon; icon plus label; icon plus kbd or badge; text only).
2. **Blocking, narrow: the installed bin's unreadable catalog.** `scripts/validate.mjs` ~632: with `catalog.json` unreadable (EACCES) or a folder, the installed bin says "Run npm run build, or pass --fresh"; the outer `catch` lost its package branch. In the package: "cannot read the catalog: catalog.json beside bin/ cannot be read (<the error's code>). Reinstall affine-ui-catalog." (exit 2); and a catalog holding `null`, `{}` or `[]` gives "… is not a catalog" (exit 2), not a stack. A line holds each, red before.
3. **Notes (each red under its mutation, then green):**
   - the model-name test (`kit/test/block-composer.test.js` ~327) stays green with `display: -webkit-box` on the model button while the label paints under the caret: read what bites (painted pixels of the caret's cell, or the label's clip against the caret's box), red under `-webkit-box`, `inline-flex`, no overflow, no ellipsis. If WebKit at 22px already paints "C…" over the caret in the unmutated fixture, that is a fault to fix in the composer, not to skip;
   - the package ceiling ships an unimported `kit/core/scratch.js` (the expectation reads that whole folder): hold `kit/core` to what a shipped file imports or an explicit list with reasons;
   - the prune (`scripts/lib.mjs` ~1177) deletes through a symbolic link to a folder (an `npm install ../affine-ui` inside the catalog's folder empties the runtime on every build): remove a link, never follow it; and remove strays beside the two packages in `dist/packages/`;
   - the check crashes on a non-list `sideEffects` (`TypeError: pk.sideEffects.map`): a FAIL line, and the check goes on; fix `silent()`'s precedence (~2191);
   - unheld: `~` as `+` in the round rule (if the new state replaces that selector, say so), the allowance-reason rule, the dotfile prune.
4. **Sentences.** `composer.css` ~6; L-210's `result.md` item 1 (delete ", the button's own icon-only test"); L-212's `result.md` item 1 ("an icon with the `hidden` attribute does not count; one hidden by a style, which `ui-button` also leaves out, still does" — then say L-213 replaced it); `scripts/check.mjs` ~2123 and `scripts/lib.mjs` ~1206 "cannot ship" (true after item 3, or say what it allows); the composer test's names (~298 "whatever icons with `hidden` it holds", ~327 "it is not a flex or grid container" unless item 3 makes the longer claim true).

Run `node scripts/check.mjs --only button,block-composer` in three engines, `npm run check:static`, then `node scripts/stack.mjs done L-213 --only button,block-composer`. Write `result.md` before `done` (so `done` commits it), with each mutation and its result.
