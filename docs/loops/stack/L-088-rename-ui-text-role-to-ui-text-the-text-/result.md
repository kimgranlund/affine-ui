# L-088: Rename ui-text-role to ui-text; the text-control base moves (result)

Status: record.

Built from the brief and D87 (the user, 2026-11-28: "Rename to ui-text"). **No check, mutation or screenshot ran**, at the user's word: the tests are renamed and edited, not run. `npm run build` and `npm run check:static` ran once each at the end (see "Build and static check").

## What changed

1. **The text-control base moved** from `kit/components/text/` to `kit/components/text-field/`: `text.js` became `text-field.js`, `text.css` became `text-field.css`. The class keeps its name, `UITextElement`, and every manifest keeps `base: "UITextElement"`: only its path moved, so `kit/manifest.ts`'s base type is unchanged.
   Why `text-field`: it is the folder the layer's scope names, and it says what the base is, the editable field of a typed-text control (input, number, textarea, the date picker, the combo box, the code box), as `toggle/` says what its base is. Updated: the imports and path comments in `input`, `number`, `textarea`, `date-picker` and `combobox` (class and CSS files), `kit/test/harness.js`, `kit/test/index.html`'s and `demo/index.html`'s links, `scripts/lib.mjs` (`cssFiles`, the base sheet a page links), `scripts/check.mjs` (the two reads of the base source with a component's, the block-rule fixtures' base file name, a message naming the base sheet), and `kit/CLAUDE.md` (the folder table, the link order, "add the tag to …", the timing line).
2. **`ui-text-role` is now `ui-text`**, in `kit/components/text/`: `text.js` (class `UIText`, was `UITextRole`), `text.define.js`, `text.css`, `text.manifest.ts` (id `text`, tag `ui-text`). Its 20 public properties are now `--text-<variant>-<facet>` (private `--_text-…`): no token is named so (the type tokens are `--text-<role>`, `--text-<role>-sm`, `-lg`, `--text-edge`, `--text-floor`, `--text-pad`, `--text-huge`), so the plain prefix is used and no distinct one was needed. The registry import (`textManifest`), `kit/choices.ts`, `kit/a2ui.ts` (the tag in Text's mapping, its note rewritten: the old note said the folder was the base), `demo/demo.js` and `demo/index.html` (define file, link, the seven specimens).
3. **Tests.** `kit/test/text.test.js` (the base's tests) became `kit/test/text-field.test.js`; `kit/test/text-role.test.js` became `kit/test/text.test.js` (the conformance line wants `kit/test/<id>.test.js`), tags and the property in it renamed; `kit/test/suite.js` lists `text-field` where it listed `text`, and `text` where it listed `text-role`. `kit/test/beforechange/text.js` (the rows of input, number and textarea) became `kit/test/beforechange/text-field.js`, with its import and the family skip list in `kit/test/beforechange.test.js`: left as `text.js`, it would have been taken by the conformance line as ui-text's own rows file, so a key added to ui-text later would pass with no rows.
4. **A check line fixed.** The catalog leak line (`scripts/check.mjs`, `holds`) found a class name by substring, so ui-text's `UIText` was "leaked" by every `"base": "UITextElement"` in `kit/catalog.json`. A class name now counts only as a whole name, as L-085 made a file name count only as a name; three fixtures added beside that line's three (a longer class name is not a leak, a quoted and a bare one are). Written and syntax-checked; the line itself has not rerun (below).

## For the 0.36.0 news (breaking)

| Was | Is |
|---|---|
| `kit/components/text/text.js` (UITextElement) | `kit/components/text-field/text-field.js` |
| `kit/components/text/text.css` | `kit/components/text-field/text-field.css` |
| `kit/components/text-role/text-role.js` (`UITextRole`) | `kit/components/text/text.js` (`UIText`) |
| `kit/components/text-role/text-role.define.js` | `kit/components/text/text.define.js` |
| `kit/components/text-role/text-role.css` | `kit/components/text/text.css` |
| `kit/components/text-role/text-role.manifest.ts` (id `text-role`) | `kit/components/text/text.manifest.ts` (id `text`) |
| `<ui-text-role>` | `<ui-text>` |
| `--text-role-<variant>-<facet>`, each of the 20 | `--text-<variant>-<facet>`: `--text-body-size`, `--text-body-line-height`, `--text-caption-size`, `--text-caption-line-height`, `--text-caption-color`, `--text-label-size`, `--text-label-line-height`, `--text-title-size`, `--text-title-line-height`, `--text-title-weight`, `--text-subheading-size`, `--text-subheading-line-height`, `--text-subheading-weight`, `--text-heading-size`, `--text-heading-line-height`, `--text-heading-weight`, `--text-display-size`, `--text-display-line-height`, `--text-display-weight`, `--text-display-tracking` |

## What breaks for a page

- A page that links `kit/components/text/text.css` for its text controls now loads ui-text's stylesheet instead, silently: no error, the controls lose the base's rules (white-space, the placeholder, the part filling a textarea). Link `text-field/text-field.css`.
- A module that imports `UITextElement` from `…/components/text/text.js` fails to load (no such export). Import it from `…/components/text-field/text-field.js`.
- `<ui-text-role>` is no longer defined, and a `--text-role-*` set by a page reaches nothing.

## Plan defects: files outside the scope that name the old paths

Not edited, per the brief; each needs a one-line change.

- **`kit/components/otp/otp.js:31`** imports `UITextElement` from `../text/text.js`, which is now ui-text's class file. **This breaks the build**: esbuild stops on "No matching export in kit/components/text/text.js for import UITextElement", so `demo/dist/demo.html` and `site/dist/site.html` do not build, and the kit bundle with them. Fix: `from '../text-field/text-field.js'`; also the path comments in `otp.js:4-5` and `otp.css:4-5` (`text/text.js`, `text/text.css`).
- **`prototypes/end-cells/index.html:14`** links `../../kit/components/text/text.css`. It still resolves, to ui-text's stylesheet, so the prototype's text controls lose the base rules with no error and no check catches it. Fix: `text-field/text-field.css`.
- `kit/manifest.ts:112`: the comment "UITextElement is kit/components/text" is now false; it is `kit/components/text-field`.
- `docs/STATE.md:179` names `kit/components/text/text.js`; it is `kit/components/text-field/text-field.js`. `docs/decisions.md` names `UITextElement` only, still right.

## Picks, not confirmed

- The folder name `text-field` (the scope's own name) and the file names `text-field.js`, `text-field.css`, `text-field.test.js`, `beforechange/text-field.js`.
- `UITextElement` keeps its name beside the new `UIText`.
- The plain `--text-` prefix for ui-text's properties: no clash by name, but a reader may mistake `--text-body-size` for a type token beside `--text-body`.

## Build and static check

`npm run build`: exit 1. `demo/dist/demo.html` and `site/dist/site.html` do not build, both on `kit/components/otp/otp.js:31:9: No matching export in "kit/components/text/text.js" for import "UITextElement"` (the first plan defect, above). The tokens, the catalog and the jig built.

`npm run check:static`, once: exit 1, 385 pass lines, then a crash (an esbuild stack trace, the same otp error, after the site's story lines), so its later lines did not run and it printed no total. Its FAIL lines:
- `demo/dist/demo.html builds`, `site/dist/site.html builds`, `the build is deterministic`: the otp import.
- `schema: the built pages … pass the validator whole`, and the site's `every registry entry has a page`, `each page's tables equal their manifests`, `each page's title, h1 …`, `every registered stylesheet and define file is in the file`: each reads the stale `site/dist/site.html` left from before (`ui-text-role`, `/components/text-role`), which could not be rebuilt.
- `kit/catalog.md and kit/catalog.json hold no … class …`: `kit/catalog.json holds text's "UIText"`. Caused by the rename and fixed (item 4); confirmed only by reading the built catalog (no whole `UIText` in either file), not by a rerun.

The sections after the site's (prototypes, agents, records, vocabulary, entry files) never ran. By hand: `kit/CLAUDE.md` keeps 60 non-blank lines and no line over 70 words; `docs/loops/route-trial/tasks.json`, `docs/loops/README.md`, `.claude/` and every `CLAUDE.md` name none of the old paths. Nothing has checked ui-text's site page or the demo under the new names, and the leak line's new fixtures have not executed.

Once `otp.js` imports from `text-field/`, the build should pass, the site rebuild, and every line above with it; this was not run.
