# L-046: result

Status: record.

Stage 4b of `docs/loops/schema-stages/plan.md` (D55), built in the main checkout on `main`, uncommitted. The validator now recognises a pattern by its element and class, and reads inside blocks and shells. Seven layer manifests carry rules, and each rule has a counter-example; no other layer gained one. Nothing in the repo's markup turned red.

## 1. The validator (`scripts/validate.mjs`)

How it recognises a layer:
- A pattern is its manifest's `selector` read as element and class. `dialog.dialog` matches a `<dialog>` with `dialog` among its classes, so `<div class="wide empty">` is `div.empty` and `<div class="emptyish">` is not.
- A block, a shell or a private component is recognised by its tag, from the catalog's `blocks`, `shells` and each one's `private`.
- None of these is a kit element. `kit()` stays the components' lookup, so `kinds`, `accepts`, `count` and `native-control` apply to components only. (If a block were a kit element with no kinds, every native button in `block-jig` or `shell-app` would be a `native-control` error.)

What it does with them:
- **Looked inside.** `collect` no longer stops at a `block-` or `shell-` tag. Their content is validated as the rest of the document, so `needs-name`, `within` and `context` now fire there in document mode.
- **Parts.**
  - A `data-part` written directly in a layer is that layer's part if its `children` declare it. If they do not, it is `unknown-part`.
  - A declared part can hold further parts, at any depth, as long as each one is declared (story > pair > side > code).
  - A part that is itself a kit element, a pattern or a block holds its own parts. `block-command`'s `dialog.dialog` is an example.
  - A deeper `data-part` the layer does not declare is left to `stray-part` advice, as before.
  - Layer parts take no `stray-part` advice any more. Before this layer, the parts of `div.item`, `div.alert` and `dialog.dialog` drew it on every example.
  - No `part-twice` check runs: a layer's children carry no `count`.
- **Attributes.** A block's or shell's attributes are checked against its `props` as a component's are (unknown-attribute, enum-value, boolean-value, number-value, missing-prop). A private component's props are not in the catalog, so its attributes are not checked. A pattern has no props.
- **Rules.** A layer's `rules` run with the fault owned by its selector or tag. The CLI therefore prints that manifest's `fix:` line, from the catalog's `corrections`, which now hold the layers' counter-examples.
- **Retired:**
  - The `title-outside-head` advice, which was hard-coded to three selectors, is replaced by the `head-holds-title` rule listed on those patterns.
  - The `layer-tag` advice is gone. A `block-` or `shell-` tag the catalog lacks is now `unknown-tag`, as a `ui-` tag is.
  - `ADVICE` is now parse, accepts, order, stray-part, experimental.
- **Messages.** The messages of `needs-name` and `head-holds-title` name the owner (`nav.breadcrumb has no name`). For an element that is not a kit element, the `needs-name` message drops "a ui-field or a label element does not name it".

## 2. The type, the catalog and the guides

- **`kit/manifest.ts`.** `PatternManifest` gains `rules?: Rule[]` and `counterExamples?: CounterExample[]`. Four comments that said the validator skips layers now say what it reads.
- **`scripts/lib.mjs`.**
  - A pattern entry in `kit/catalog.json` gains `rules`. Its allow-list is now 14 keys.
  - `corrections` hold the patterns', blocks' and shells' counter-examples, keyed by selector or tag.
  - `kit/catalog.md`:
    - It prints a pattern's rules, as it already did a block's.
    - Its header line says `npm run validate` reads the patterns, blocks and shells in the markup.
    - The Patterns lede says the same.
- **Guides, inside the budgets.**
  - `scripts/CLAUDE.md`: two lines sharpened, still 60 non-blank lines. One is validate.mjs's line in the file table; the other is the layer-manifest line under schema.
  - `kit/CLAUDE.md`: the Consume line sharpened, still 60.
  - `kit/patterns/CLAUDE.md`: item 8 gains `rules` and counter-examples, and Consume names `rules`.
  - `kit/blocks/CLAUDE.md` and `kit/shells/CLAUDE.md`: one line each.
- **Pattern notes.** The notes of `dialog.dialog`, `dialog.drawer` and `div.empty` said "The validator does not look inside a pattern, so nothing refuses that markup". They now say the validator refuses it (head-holds-title, D55).

## 3. The new rules (D53: the builder's sentences, standing unless the user objects)

Each rule has one counter-example. Each counter-example fails as a document with exactly its rule, and its fix passes.

| Layer | Rule | Sentence | Counter-example |
|---|---|---|---|
| `dialog.dialog` | `head-holds-title` | The heading and its description sit inside the head part, never directly in the dialog: there they stand one gap apart instead of together. | A heading directly in the dialog |
| `dialog.dialog` | `needs-name` | The dialog is named: aria-labelledby with the heading's id, or aria-label when it has no heading. | A dialog with no name |
| `dialog.drawer` | `head-holds-title` | (as the dialog's, "the drawer") | A description directly in the drawer |
| `dialog.drawer` | `needs-name` | The drawer is named: aria-labelledby with the heading's id, or aria-label when it has no heading. | A drawer with no name |
| `div.empty` | `head-holds-title` | (as the dialog's, "the empty state") | A heading directly in the empty state |
| `nav.breadcrumb` | `needs-name` | The nav carries aria-label ("Breadcrumb"): a page has other navigation landmarks, and an unnamed one is not told apart from them. | A breadcrumb with no name |
| `nav.pagination` | `needs-name` | The nav carries aria-label ("Pagination"): … (as the breadcrumb's) | A pagination with no name |
| `section.toasts` | `needs-name` | The section carries aria-label ("Notifications"): it is a region, which a reader finds by its name. | A toast section with no name |
| `block-nav-menu` | `needs-name` | The block carries aria-label ("Main"): it is a navigation landmark, and a page has others. | A nav menu with no name |

Each rule restates what the manifest's `a11y.name` or a D51 note already said. No layer gained a rule its manifest did not already state. `needs-name` fires only in document mode, as on a component, so a manifest example (a fragment) need not carry a name.

## 4. What turned red (brief item 4)

Nothing:
- **Probe.** Before the rules were added, and again after, the validator ran over these, with no error:
  - `demo/index.html`, `demo/shell.html` and `jig/jig.src.html` as documents, the content of every block and shell included;
  - every example and `examples[]` of every component, pattern, block, shell and private manifest, as fragments;
  - every layer example as a document.
- **The site.** The site's specimens and story samples (`scripts/site-check.mjs`) pass under `check:static`.
- **`kit/test/cases.js`.** It passes under the kit's-own-pages line.
- **Advice.**
  - Layer parts no longer draw `stray-part`.
  - Still advice, and unchanged: `block-index`'s `template data-part="preview"` and `ui-button data-part="preview-button"`. They sit in a `td`, which is no part chain, and the manifest names them only in prose.
  - Also unchanged: `table.index`'s `span[data-part=text]`, and the accordion's and disclosure's summary in an `h3`.
- **The built site as one document.** This is a probe, not a check line. The whole body of `site/dist/site.html`, scripts cut, was validated in document mode by the old validator (a scratchpad copy of the file before this layer) and by the new one.
  - The old one gave 25 errors and the new one 33.
  - The 25 the two share are specimens: manifest examples, which are fragments by design, placed bare in the page. `site-check` validates them as fragments.
  - The 8 new errors sit inside `block-index` on Home and in Show everything, which the validator now reads:
    - `needs-name` on the `ui-input` and `ui-select` specimens;
    - `within` on the bare `ui-option`;
    - `context` on the bare `ui-radio`.
  - Each sits in a row's `template data-part="preview"`, two rows on each of the two pages.
  - They are the same fragments, now read through the block. The validator's parser reads a `template`'s content as children (its own note says it does not model templates).
  - The unnamed `ui-input` and `ui-select` specimens are the gap `docs/STATE.md` already records: the matrix and sheet specimens have no accessible name.
  - No check validates the site's whole page as a document, so nothing went red.
  - Choice: neither the site's markup nor the rule was changed. Whether a `template`'s content should be read as a fragment is left open (section 10).
- **Choice.** No markup was changed and no rule was narrowed.

## 5. Check lines, and what failed first

Each mutation was applied by a scratchpad script, which put the file back from its own copy afterwards. Each was run with `node scripts/check.mjs --static`, the tree rebuilt after any upstream mutation, and the status checked afterwards.

| Line | New or changed | Fixtures | Mutation that turned it red |
|---|---|---|---|
| `schema: the validator catches each fault in its fixtures` | 24 layer cases on a fixture catalog: three patterns, a block with a private component, and a shell, made by `catalogFrom`. Plus owner and report checks. The `layer-tag` case and the five `title-outside-head` cases are retired; one case keeps a dialog in a catalog with no pattern. | patterns: recognised by element and class, a class elsewhere, a class prefix, the class among others, unknown-part, head-holds-title (heading; description), needs-name (document; fragment), parts at depth, a deeper undeclared part, a part under a plain element. Blocks: inside a block (an unknown tag; a component's fault), inside a shell, inside a block a pattern's rule, an unknown block tag, an attribute, an enum, green attributes, unknown-part, the block's own rule, a part that is a pattern, a private component's unknown part. Owners: dialog.dialog, block-x; the CLI's `fix:` line. | Claiming no layer part: FAIL. Running no layer rule: FAIL. An unknown block tag allowed: FAIL. Block attributes unchecked: FAIL. |
| `schema: every pattern, block, shell and private manifest's examples pass the validator and each of its 9 counter-examples fails for its rule alone` | new | on the real manifests | Running no layer rule: FAIL. `breadcrumb`'s counter-example given a name, so it trips nothing: FAIL. Pattern rules dropped from the catalog upstream: FAIL. |
| `schema: the layers' counter-example line catches one that trips nothing, one that trips two and a failing fix (3 fixtures on the dialog pattern)` | new | 3 | Running no layer rule: FAIL. |
| `schema: the layer-manifest rules catch each fault in their fixtures` | 5 new fixtures. The block fixture now lists the `needs-name` rule its counter-example breaks. | a pattern rule the validator does not implement; a pattern rule with a built-in id; a pattern rule nothing trips; a block rule no counter-example trips; a block counter-example breaking a rule it does not list | The built-in-id test removed: FAIL. |
| `kit/catalog.json (schema 2): … with its manifest's status, summary, use, avoid and rules …` | `rules` added to the second derivation | a pattern's rules dropped | `rules` dropped from `layerCatalog`'s pattern pick (upstream, rebuilt): FAIL. |
| `kit/catalog.json: each pattern, block and shell entry … holds only its allow-list's keys (14, 18 and 6)` | `rules` in `PATTERN_ENTRY` | existing | `rules` taken back out of the allow-list: FAIL. So do the component allow-list line and the leak line. |
| `schema: the kit's own pages (demo, shell, jig), every manifest example and kit/test/cases.js pass the validator on the real catalog` | Its second pass, which re-validated a block's content as a fragment, is gone: the validator now reads it in the document. | — | Not on its own: with the `block-`/`shell-` skip put back into `collect`, this line stays green, because no page holds a fault inside a block. The fixtures line and the layers' counter-example line fail instead (the nav menu's counter-example is a block). |
| The layers' `corrections` (`scripts/lib.mjs`) | new | the fixture that asks for the CLI's `fix:` line on a pattern's counter-example | The corrections loop emptied (upstream, rebuilt): the fixtures line FAILs. |

`npm run validate` on a hand-written page with wrong patterns (a scratchpad file holding an unnamed breadcrumb, a dialog with its heading outside its head and an undeclared part, and an unnamed `block-nav-menu`):

```
error  unknown-part  line 2 <div>: data-part="footer" is not a part of dialog.dialog (its parts: head, heading, description, actions)
error  needs-name  line 1 <nav>: nav.breadcrumb has no name: give it aria-label or aria-labelledby (a placeholder or a title is not a name)
  fix: A breadcrumb with no name: <nav class="breadcrumb" aria-label="Breadcrumb"><ol><li><a href="#home">Home</a></li><li><a aria-current="page">Patterns</a></li></ol></nav>
error  head-holds-title  line 2 <h2>: data-part="heading" sits directly in dialog.dialog: put it inside its <div data-part="head">, where the heading and its description sit with no gap between them
  fix: A heading directly in the dialog: <dialog class="dialog" open aria-labelledby="del-h"><div data-part="head"><h2 data-part="heading" id="del-h">Delete the file?</h2></div><p>It cannot be undone.</p></dialog>
error  needs-name  line 3 <block-nav-menu>: block-nav-menu has no name: give it aria-label or aria-labelledby (a placeholder or a title is not a name)
  fix: A nav menu with no name: <block-nav-menu aria-label="Main"><ul><li><a href="#home" aria-current="page">Home</a></li></ul></block-nav-menu>
4 errors, 0 advice
```

The CLI exited 1.

## 6. The site

- **What changed.** The `block-nav-menu` sheet now has a Rules part, because the site prints a block's rules. Its line reads: "The block carries aria-label ("Main"): it is a navigation landmark, and a page has others. `needs-name`".
- **Screenshots.** `shots/block-nav-menu-rule-1280-chromium.png` and `-400-chromium.png`, in Chromium only. The part sits between Properties and Notes and wraps cleanly at 400.
- **Pattern sheets.** They print no Rules part: `site/pages.mjs` gives a pattern `rules: []`. That was out of scope, because no markup failed, so the six patterns' rules show in `kit/catalog.md` and not on their sheets.

## 7. Picks, not confirmed

- Turning `title-outside-head` (advice) into the `head-holds-title` rule (an error) on the three patterns. L-035 made it advice because the validator knew no pattern. That markup is now refused, as it is on `ui-card`.
- Which layers take which rule (section 3), and every sentence and counter-example.
- A `block-` or `shell-` tag the catalog lacks is `unknown-tag` (an error), no longer advice.
- An undeclared `data-part` directly in a layer is `unknown-part` (an error). A deeper one stays `stray-part` advice.
- No `part-twice` and no required-region check on layers. Regions and children carry no `count`, and `shell-app`'s required `main` is an element, not a `data-part`.
- No `experimental` advice on blocks and shells, though every one is experimental, to keep pages quiet. Components keep theirs.
- A private component's attributes are not checked, because the catalog's private entry has no `props`.
- A pattern is matched by tag and one class. An element that matches two patterns takes the first in registry order.

## 8. What is now false in `docs/STATE.md`

- "The manifest schema (D30)": the validator reads patterns, blocks and shells. "`PatternManifest` has no `rules` or counter-examples" (Known gaps, Patterns) no longer holds.
- "The blocks, recorded and not fixed": "neither manifest has a counter-example (the validator does not look inside a block)". The validator looks inside, and `block-nav-menu` now has a counter-example. `block-command` still has none, by D55.
- "The title and its sentence (D51, L-035)": "the three patterns get advice (`title-outside-head`), the first place the validator reads a pattern's selector". They now get the error `head-holds-title`.
- "Next", item 3: 4b is built (L-046); 6b, 6c and G remain.
- The `check:static` count: 379 passes on this tree.
- The site's `stale` line names a new hash (section 9).

## 9. The check

- **`npm run build`.** It built every generated file.
- **`npm run check:static`.** "all checks passed", with 379 passes, 0 FAIL and 0 skip.
- **`npm run check`.** It exited 0 with "all checks passed".
  - The tool's hook refused `run_in_background`. The check therefore ran detached through `gate_lock.py run`, and its exit status was written to the log.
  - Counted from the log, as `^pass` lines: 6,993 passes, 0 FAIL, 0 skip. By engine: Chromium 2,205, Firefox 2,204, WebKit 2,204.
  - One `stale` line, expected because the site changed (the nav menu's Rules part): "Affine UI (the site): site/dist/site.html is not what was published (ce0be15b2b2afd23); republish it, then set published: "4f47d90882b06733" in docs/registry.ts".

Found, not changed:
- The fixture "head-holds-title: a pattern that does not list the rule" proves `unknown-part`, not the rule's absence: the story fixture declares no `heading`. The case still holds that no `head-holds-title` fires there, but a fixture pattern declaring `heading` without the rule would say it more plainly.
- Nothing holds `kit/catalog.md`'s pattern `Rule` lines but "is current".
- The site text that changed:
  - the nav menu's Rules part;
  - one sentence in the Notes of `dialog.dialog`, `dialog.drawer` and `div.empty`, which now says the validator refuses a heading outside the head.

## 10. Not done

- A pattern's rules are not on its site sheet (section 6).
- Screenshots in Chromium only.
- No created-part check for a layer in upgraded mode: the browser's "examples run" line mounts components only. `block-index` creates `stage` and `preview` while declaring them by "author".
- `block-index`'s `preview` template and `preview-button` sit in a cell, and stay `stray-part` advice. The manifest names `preview-button` in prose only.
- A `template`'s content is validated in document mode, as its parser has always read it. A preview template holding a manifest example (a fragment) therefore reports that fragment's document-only faults (section 4).
