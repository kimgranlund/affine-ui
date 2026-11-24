# L-022: result

Status: record.

What the review of L-015 to L-021 left unguarded, each item proven red first. Files changed: `scripts/check.mjs`, `scripts/site-check.mjs` (a comment), `scripts/CLAUDE.md` (one Author line), `kit/test/pattern-dialog.test.js`, `kit/blocks/command/command.manifest.ts`, `kit/blocks/nav-menu/nav-menu.manifest.ts`, `docs/loops/route-trial/tasks.json`, and the generated files `npm run build` rewrote (the site prints the two new keymap rows).

## 1. The index item's manifest, id and name

- Red: in `indexFrom`, the `ui-button` item got an `m` whose `variant` default was "primary". After a build, `kit/catalog.json`, `kit/catalog.md` and `site/dist/site.html` all changed, and `check.mjs --static` exited 0 ("all checks passed").
- Built: `indexProblems` now has three more rules. `manifest` passes when an item's `m` is the registry's own manifest, by identity or by `isDeepStrictEqual`. `id` and `name` compare with a second derivation: the name is the tag, the pattern's selector or the group's title. `registryList` now carries `id`, `name` and `m`. Three fixtures mutate the index alone, on the first component (on a pattern, a wrong id would also trip `pattern-key`): another manifest with one prop default changed, a wrong id, and a wrong name. The fixtures line now says 10 fixtures.
- Green: with the same mutation, build, then `--static` exits 1: "ui-button carries a manifest that is not its registry's own". The reviewer's upstream name and id mutations (block-command named "command"; ui-input with the id "button") each fail the index line too. With the three rules disabled, the fixtures line fails for all three.
- `scripts/site-check.mjs`'s comment on `expected()` now says it reads `data.catalog`, built from the index's `m`, and that `check` holds `m` (the brief's words).

## 2. Two descriptions across one or two undrawn elements

- New test, run on the dialog, drawer and empty patterns at 14px: `H template D P D2` gives D 0px and D2 20px; `H template [popover] D P D2` gives D 0px and D2 20px; `H P D H template D2` gives D 20px and D2 0px.
- Red: the reviewer's mutation D (the one- and two-undrawn selectors deleted in the four stylesheets) fails the test in Chromium, Firefox and WebKit. In every surface and every case, each description that should read 0px reads 20px. Restored, it is green in all three engines.
- `ui-card` is not in the test. The validator refuses every one of the three markups in a card ("part-twice": two descriptions, and in the third case two headings). With one description, the any-run selector covers the card, so its one- and two-undrawn selectors (card.css:33-34) can still be deleted with every test green. That is right under its contract, and no test can tell. Nothing else in the stylesheets was changed.

## 3. block-command's own Escape branch

- Row 6 is new. It uses the same `says` as row 5, word for word ("Escape closes the list; the next Escape closes the palette, and focus goes back to the trigger"). It runs on the shown-open, non-modal palette `PALETTE(' open')`, starts on the text, with `before: ["ArrowDown", "Escape"]` and `keys: ["Escape"]`, and expects `open: false`.
- Red: with the `else if (event.key === 'Escape')` branch removed from `command.js`, row 6 fails in three engines (":state(open) is true, not false"). Row 5 stays green, as the reviewer found. The block's own test, "Escape closes the list, then the palette…", also fails in three engines, so the branch was already guarded by the suite, but by no keymap row.
- Row 6 holds the "closes the palette" clause only, not the focus clause. A palette shown by its attribute has no opener, and `#finish()` returns before it moves focus. Row 5 still holds the focus clause for the modal palette.

## 4. nav-menu: focus moving out

- Row 4 is new, the reviewer's: it starts on the first summary, with `before: ["Enter"]` and `keys: ["Shift+Tab"]`, and expects `aria-expanded` "false" and `open: false`, with no focus expectation. It is green in three engines.
- Red: with `focus: false` added to the block's `dismissable` call in `nav-menu.js` (the block's line, not `kit/core/dismiss.js`), row 4 fails in three engines (`aria-expanded` is "true"; `:state(open)` is true). The block's focus-leaving test fails too.

## 5. The route trial's key

There are 47 tasks. The reviewer read 13, and I read the other 34. A script checked every consumer task against `kit/choices.ts`: each task's text is its question and its `when`, and each `expect` is its `use` (the catalog heading and the manifest of the tag, the pattern's manifest, or "Which to use" for a native `<a>`). All 37 agree. Changes:

- `label-1` gets `mustName: ["layout=\"hidden\""]` and `label-2` gets `mustNotName: ["layout=\"hidden\""]`, both defined in a new top-level `mustName` text. The catalog has no heading that tells the two options apart: both are `### ui-field`, and the hidden layout shows only under "Which to use" and inside ui-field's own section. The shape rule of `check` ignores extra fields, and `check` does not read these two. `mustNotName` is a pick: without it, a hidden-label answer would still match `label-2`.
- `author-demo`: `kit/components/registry.ts` is replaced by `demo/demo.js`, which imports the define file of every tag the page uses (`demo/CLAUDE.md`, the file list).
- `author-kit`: adds `kit/test/index.html`. `kit/CLAUDE.md`'s step 4 says "link its CSS in `test/index.html`".
- `author-patterns`, `author-blocks` and `author-shells`: each adds `kit/test/suite.js`, which its guide's test step names ("in `kit/test/suite.js`"). This is a pick, applying one standard: every existing file the guide's steps name, and no file the task does not touch.
- The other author tasks (tokens, jig, site, scripts, claude) are unchanged.

## 6. scripts/CLAUDE.md

- The Author line is added word for word. The file has 59 non-blank lines.

## Check

- `npm run build`: exit 0.
- `node scripts/check.mjs --static`: exit 0, with one `stale` line (the site).
- `npm run check`, run after the last source edit: exit 0, 6,685 passes (399 outside the browser, Chromium 2,096, Firefox 2,095, WebKit 2,095), 0 FAIL, 0 skip.
- One `stale` line: "Affine UI (the site): site/dist/site.html is not what was published (4eef0a8e27fe1fc8); republish it, then set published: "cb6be031332c2876" in docs/registry.ts".
- This file was written after that run.

## Found

- `site/CLAUDE.md`'s Author line "`scripts/site-check.mjs` never derives from the index, so a wrong index item fails the index tables" is only half true. The site's component sheets read `data.catalog`, which is built from the index's `m`. That gap is closed by `check`'s index line now, not by the site's lines. The line was out of this layer's scope.
- The card's one- and two-undrawn selectors are unreachable under its contract (item 2).
- `author-kit` names no demo file, though `check` fails for a component the demo does not hold. `kit/CLAUDE.md` does not say so, and `demo/CLAUDE.md` does.
