# check-upkeep: result

Changed: `scripts/check.mjs`, `scripts/lib.mjs` (`registryLacksDefault`, and `noDefault` on a private registry), `kit/test/cases.js`. `serve.mjs` and `suite.js` are unchanged.

Proof:
- `npm run build`: exit 0.
- `npm run check:static`: exit 0, 190 pass (185 before).
- `--only button,recipe-dialog,shell-app,block-jig,pages`: exit 0 in Chromium, Firefox and WebKit.

How each red was made: on a throwaway copy, `scripts/_red.mjs`, with one rule disabled, or with a browser route that served an altered stylesheet or jig page. The copy was deleted after each run. No kit file was written. The new lines found nothing wrong in the real kit.

| # | What the check does now | Red run |
|---|---|---|
| 1 | The reach lines cover every item with `properties`: components, private components, blocks, shells and recipes, picked by `named()`. A layer item's case is its `example`; a recipe's root is its selector. The page links the item's CSS (what it uses, then private, then its own) and imports its define files. Inline custom properties on the root move to the host first, else the App Shell's `--shell-app-min-height` is deleted by the unset. `cases.js` applies `STATES` and `EXTRA` to `ui-` tags only. | Routed `dialog.css` (its bg read removed), plus `sidebar.css` and `app.css` (public names renamed). Both reach lines FAIL in all 3 engines and name the three properties. |
| 2 | **Fails on an unlisted file; the list is not derived.** `FILES` sets the run order and the files run serially, so a derived list would reorder them and would also run a half-written file. The line reads `FILES` by running `suite.js` in Node, bundled by esbuild with `harness.js` stubbed and no test file in reach. It compares with the disk both ways, fails a name listed twice, and runs in `check:static`. The fixtures use a fixed suite text. | With the rule disabled, the fixture line FAILs: an extra file on disk, a file dropped, a file commented out. |
| 3 | (a) The built jig reports undefined tags and whether `block-jig` is defined, before and after it runs. It also reports any `ui-` tag inside `block-jig` that is not in its `uses`. (b) A static line per block and shell: every `<ui-…` its class writes in a string must be in `uses`, its private components or its own tag. The class is read by a tokenizer over esbuild output: comments and regexes are skipped, `'<ui-'+'card>'` is folded, and a selector string does not count. (c) The bundle line also counts the tags `jig.js` writes. | (a) `block-jig`'s define call removed from the routed page, and separately a `<ui-tooltip>` added: FAIL in 3 engines, naming `block-jig` and then `ui-tooltip`. (b) With the rule disabled, 5 written forms FAIL. (c) A written `ui-tier` injected: FAIL. |
| 4 | A folder without `<id>.manifest.ts` fails, naming the folder. This covers `kit/recipes`, `kit/blocks`, `kit/shells` and every private `components/`. | With the rule disabled, 3 fixtures FAIL: a block folder with a shadow-root class and a `ui-z` define file, a CSS-only recipe, and a private folder. |
| 5 | The private-import line parses classic inline scripts: no type, or a JavaScript MIME type, in any case. A `type="application/json"` script stays data. | With the rule disabled, 3 fixtures FAIL. The green fixture page holds a JSON script and a comment that both name the private path. |
| 6 | Three new fixture faults: a block names a recipe whose script it does not import; a shell's define file drops its private import; a shell's define file has that import only in a comment. | With each rule disabled, the layers fixture line FAILs on all 3. |
| 7 | A registry with only a named export prints `<path> has no default export … end it with export default <list>;`. This covers private registries and the three layer registries. `registryLacksDefault` was run on real modules in the scratchpad: named-only true, default false, missing false. | With the rule disabled, 2 fixtures FAIL. |
| 8 | `emIn` catches a sign, any case and an exponent, and skips `rem` and names. `cssRules` reads nested rules (with `&`, or as a descendant), `@media` nested in a rule, and `@property`, which counts as declaring its name. The custom-property message names only `join.css`'s two channels and the slider's three. | The old regex, parser and message restored: 15 faults FAIL (3 `emIn` self-cases and 12 fixtures). |
| 9 | The guard is now `ownEventForms(code)`. It also refuses an event built with a non-literal type (`fire(el, type)`), `createEvent`, `initEvent`, and a dynamic `import()` of `shared.js`. Its failure text names what it cannot see: a kit/core helper that fires, an event built elsewhere, a computed constructor. A new fixture line runs 12 red forms and 6 green ones. | With the new forms disabled, 6 fixtures FAIL. |
| 10 | **kinds**: the validator's `accepts` and interactive tests and `layoutOnly` read them, so kinds are now checked against `a11y.role`, with the tables `ROLE_KINDS` and `KIND_ROLES` named in the message. **prop role**: only the catalog reads it. It is checked where type or name settles it: an enum is config, `name` is id, `disabled`, `required`, `checked` and `readonly` are state, `defaultValue` is config. **status**: only the `experimental` advice reads it, and nothing in the repo can tell stable from experimental, so no new line. | A button without `action`, with the catalog rebuilt from it: the card examples, page validation and catalog lines go red, and `kit/button`'s own schema line goes red only with the new rule on. With the new rules disabled, 7 fixtures FAIL. |

Reach time, all 17 components plus the dialog, the App Shell and its sidebar:

| Engine | Original check, components only | Now, with the layer items |
|---|---|---|
| Chromium | 13.3 s | 13.6 s |
| Firefox | 12.8 s | 13.1 s |
| WebKit | 15.4 s | 15.7 s |

The original was timed with the same `--only`, on a copy of the original file. The layer items add about 0.3 s. The "6 to 8 s" figure is this machine's state, not a change. A new `time` line prints the figure; the line names are unchanged.

## Left, and why

- Prop roles that type and name do not settle (content against config on a string): nothing independent says which is right.
- A tag the jig builds from a variable is seen only in the browser, and only in markup written at load. A tab switch was not driven.
- The full `npm run check` was not run, as the brief says. The browser run was partial.

## Guide lines: replace whole lines, no line added

1. `scripts/CLAUDE.md` line 24, 64 words: "2. **kit**: the registry lists every component; each manifest's tag, tokens and colours equal its class, define file and stylesheet; no shadow root, slot or token in a class; no `px` above 2; none makes its own `input` or `change` event, one of a non-literal type, a `createEvent` or `initEvent`, or a dynamic import of `shared.js`; `kit/test/suite.js` lists every test file; the signals tests."
2. `scripts/CLAUDE.md` line 31, 65 words: replace "(esbuild's metafile, not the text of `jig/kit.js`) holds … `jig/jig.src.html` uses and exports" with "(esbuild's metafile) holds … `jig/jig.src.html` uses or `kit/blocks/jig/jig.js` writes, and exports".
3. `scripts/CLAUDE.md` line 41, 30 words: "The jig loads with no error, asks the network for no icon, has its markers, keeps `data-jig-constant` on `ui-number`, and defines `block-jig` and every tag on it after it runs."
4. `scripts/CLAUDE.md` line 54, 58 words: "… If they finish, the three reach lines (`kit/test/cases.js`) run last over every item with properties, any layer, each bounded at 20s, and a `time` line prints their length: `FAIL <engine>: the reach lines timed out at <tag>`." The old line said `ui-<id>`, which is now false.
5. `kit/blocks/CLAUDE.md` line 32, 29 words: add "one for the tags its class writes" after "one for `uses`". The current line is false: each block now prints one more line.
6. `kit/blocks/CLAUDE.md` line 20: "a module script or an `src`" becomes "a module or classic script, or an `src`".
7. `kit/recipes/CLAUDE.md` line 30: "every folder holds `<id>.manifest.ts`, and the registry, a default export, lists it;".
