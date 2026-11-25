# L-045: result

Status: record.

Stages 5b and 4d of `docs/loops/schema-stages/plan.md` (D52, D53, D54), built in the main checkout at a793a4a, uncommitted. Every pattern, block, shell and private component carries `status: "experimental"` and a `use` sentence. Seventeen of them also carry an `avoid`, eighteen avoids in all (`span.tag` has two). `kit/catalog.json` is schema 2, with `patterns`, `blocks` and `shells`, and `kit/catalog.md` has three new sections. The site shows a pattern's status where it shows a component's. Each section below gives the mutations run; each was put back afterwards.

## 1. The type (`kit/manifest.ts`)

- `PatternManifest` gains `use: string` and `status: 'stable' | 'experimental'`, both required, and `avoid?: LayerAvoid[]`.
- `LayerManifest` now requires `use` and `status`, as a component does; before this layer they were optional. Its `avoid` is `LayerAvoid[]`.
- **Private components (pick):** they take their owner's rules. `PrivateManifest` is `LayerManifest` without regions, uses and private, so it also requires `status` and `use`.
- **New type `LayerAvoid`** (`{ when, instead, why }`):
  - `kit/choices.ts` has no option for any layer, so the component rule cannot apply. That rule says `instead` is an option's `use` in a choice that also has an option for the tag.
  - A layer's `instead` names, word for word, one of: an option's `use` in `kit/choices.ts`, a kit tag (component, block or shell), or a pattern's selector. It never names the manifest itself.
  - `kit/choices.ts` was out of scope, so no choice gained a layer option.

## 2. Check lines (`scripts/check.mjs`, `scripts/site-check.mjs`)

| Line | Fixtures | Red first |
|---|---|---|
| `schema: every pattern, block, shell and private manifest holds only its type's keys, in their shapes`. It now requires `status` and `use` on all four layers; `PATTERN_KEYS` gains `use`, `avoid`, `status`. | 7 new in "the layer-manifest rules catch each fault": a pattern with no status, a pattern with no use, a block with no status, a shell with no use, a private manifest with no status, a pattern with status beta, a pattern avoid with no why. | Ran before the manifests were filled: FAIL on every layer manifest. With the required loop emptied (mutation), the fixtures line FAILs. |
| `schema: each avoid of a pattern, block, shell or private manifest names as instead an option's use, a kit tag or a pattern selector, not itself (18 avoids)` (new). | A separate line with 5 fixtures: an option's `use` passes, a tag passes, an `instead` that names nothing fails, a pattern naming itself fails, a block naming its own tag fails. | With the self-test removed (mutation), the fixtures line FAILs. With `span.tag`'s `instead` set to `span.counter` (mutation), the real line FAILs. |
| `kit/catalog.json (schema 2): every pattern, block and shell is an entry, in registry order, with its manifest's status, summary, use and avoid, and its private components under it` (new). The expectation is derived again from the registries as `check` read them, never from the index. | 8: a pattern dropped, a block dropped, the shell dropped, a private component dropped from its owner, a pattern's status changed, a block's `use` dropped, `schema: 1`, and a pattern added to the registries alone. | Upstream mutation: with `status` taken out of `layerCatalog`'s pattern pick in `scripts/lib.mjs`, this line FAILs. The two "is current" lines FAIL too. |
| `kit/catalog.json: each pattern, block and shell entry, and each private one under its owner, holds only its allow-list's keys (13, 18 and 6), and a leaked field is caught in each (7 fixtures)` (new). The allow-lists are the check's own. | 7: `tokenList` on a pattern, a block, the shell and a private entry; a pattern's note put into its summary; a block's class put into the md; a note inside an example's markup, which must not count. | Upstream mutation: with `tokenList: m.tokens` and `about: m.notes[0]` added to the pattern entries, this line FAILs, and so do the leak line, the component allow-list line and both "is current" lines. |
| `kit/catalog.md and kit/catalog.json hold no behaviour, notes, … of any manifest of any layer` (extended). | Covered by the fixtures in the row above. | Same mutation as the row above. |
| `kit/catalog.md: ## Patterns, ## Blocks and ## Shells follow ## Components, each item a ### heading in registry order with its status (3 fixtures)` (new). | 3: a shell heading renamed, a pattern's status dropped from its line, a section renamed. | Each fixture fails as written. |
| `site: each page's tables equal their manifests`. `expected()` now reads a pattern's status from its manifest (`r.status`); a token group stays empty. | Site fixtures: the old "a pattern item with a status its manifest lacks" can no longer fail as before. It is replaced by three: a pattern item whose status is dropped from the page, a pattern item with another status, and a token group item with a status. | With `expected()` writing `status: ''` for patterns again (mutation), both the tables line and the fixtures line FAIL. |

How the leak line now reads the layers:
- Their notes, behaviour, `file` and `class` are matched against the catalog's prose: every string of the parsed JSON, unescaped, with each example's markup cut.
- Their property names are not matched (a pick). A child's or region's `what` names one a page may set (`dialog.dialog`'s body names `--pattern-dialog-gap`), and `shell-app`'s example sets `--shell-app-min-height` inline. The `properties` key itself stays banned.
- The note exemption of the `keys()` walk now covers `blocks.*.props.*.note` and `shells.*.props.*.note`, as it already did for components.

## 3. The catalog (`scripts/lib.mjs`)

`catalogFrom` returns `schema: 2` and, after `components`, `patterns`, `blocks` and `shells` from `layerCatalog(index, reads)`. All three come from the index's items and are emitted from allow-lists.

- **A pattern entry:** id, selector, element, status, summary, use, avoid, load (`css`, `script`), exports, children, a11y (role, name, keys), examples (`example` first, titled "Example"), reads.
- **A block or shell entry:** tag, level, status, summary, use, avoid, load (`css`, `define`), uses, private, props, children, regions, events, states (a string state becomes `{ name }`), a11y (role, name, keys, apgPattern, tabStops; no keymap rows), rules, examples, reads.
- **Private components (pick, not confirmed):** they appear under their owner as `private: [{ tag, status, summary, use, load: { css }, children }]`. A page writes `shell-app-sidebar` but never imports it, so it has no entry of its own.

`kit/catalog.md` gains `## Patterns` (`### <selector>`), `## Blocks` and `## Shells` (`### <tag>`), after `## Components`, in the components' style:
- the element or level and the status;
- Use, and Avoid when;
- Load: a pattern's stylesheet and script with its exports' signatures; for a block or shell, the CSS of what it uses, then each private component's, then its own, then the define file;
- Attributes, Regions and the private components with their parts;
- Events, States, Accessibility and Rules;
- the examples.

The header line names the new sources and schema 2. Every existing heading is unchanged, so the route trial's `expect` entries still resolve. Before the projection was added, the catalog rebuilt byte for byte the same with the manifests filled. The version stays 0.33.0 (D71).

## 4. The site

- `site/pages.mjs` was unchanged: its index entries already took `status` from the index items.
- **The Patterns index:** with a status on every pattern it goes from `index-lite` to `index`. It has a Status column, and the staged caption shows the status under the sentence.
- **Blocks and shells:** they already had a column in `expected()`, and now carry a value.
- **Token groups and stories** show no status.

Screenshots, Chromium, in `shots/` beside this file:
- `patterns-1280`, `blocks-1280` (both staged), `patterns-staged-dialog`, `patterns-staged-badge`, `blocks-staged-command`, `blocks-staged-shell-app` (1280);
- `patterns-400`, `patterns-scrolled-400`, `blocks-scrolled-400`, `home-index-*`, `pattern-badge-*`, `block-command-*`, `shell-app-*` (1280 and 400).

What they show:
- At 1280 the list is names only. Pointing at a row puts its sentence on the stage, then "experimental" in the caption's small text, then the specimen (`span.badge` shows "New"). `block-command` has no preview, so it shows the caption and "experimental" alone.
- `blocks-staged-shell-app` (1280): pointing at `shell-app` shows its sentence, "experimental", then the live shell under it.
- At 400 (`patterns-scrolled-400`, `blocks-scrolled-400`) the index shows all three columns, and the table scrolls sideways inside its part. The Status cell reads "experim / ental", broken inside the word. `components-scrolled-400` shows the Components index: its rows say "stable", which fits, and the experimental components further down share the column's width. The break is the index's narrow Status column (1 of 10 columns), newly visible on Patterns and Blocks because every row there is experimental.
- On Home at 1280 (`home-index-1280`) the index is staged, names only, so the Patterns group's status shows on the stage caption, as on `/patterns`.
- A sheet shows no status, as a component's sheet shows none. Seen in `block-command-1280`, a full page: Specimens, Events, Accessibility, Regions, Uses, States, Properties, Notes. The `pattern-badge` and `shell-app` shots were taken but not read: `site/pages.mjs` prints no status on any sheet.

## The check

`npm run build`, then `npm run check:static`: 377 passes, all checks passed. `npm run check` on this tree: "all checks passed". The tool's hook refused `run_in_background`, so the check ran detached through `gate_lock.py run` and its exit status was not captured. `scripts/check.mjs` prints "all checks passed" only when no line failed, which is its exit-0 path. Counted from the output:
- 6,991 passes, 0 FAIL, 0 skip;
- per engine: Chromium 2,205, Firefox 2,204, WebKit 2,204.

One `stale` line, expected because the site changed: "Affine UI (the site): site/dist/site.html is not what was published (44f148221aca3c5e); republish it, then set published: "70d52554ab8db281" in docs/registry.ts".

## 5. The new sentences (D53: the builder's, standing unless the user objects)

Each `use`, then each `avoid` as "when → instead: why".

**Patterns**
- `dialog.dialog`: For a step the person must answer before going on: a confirmation, a short form, a choice; with role="alertdialog" for a destructive one. Avoid: The content is details, settings or filters the person keeps open beside the page → `dialog.drawer`: A drawer keeps the page in view at its side; a centred dialog covers it.
- `table.table`: For data a person reads across and compares: figures in columns under a header row, with the sorted heading marked. Avoid: The rows are named entries a person scans and opens, one link a row → `table.index`: The index keeps every row one control tall, flush with the sheet's text.
- `span.badge`: For a short word or number beside a name, in a status tone when the word is a status: Failed, New, 3. Avoid: It is a name in the mono face on a ruled page: a token, a tag, a file → `span.tag`: A tag is one body line tall, so the line that holds it does not grow.
- `kbd.kbd`: For a key or a shortcut named in text, in a menu or in a hint: Ctrl K beside a command. Avoid: The key hint sits inside a text box → `ui-input`: The input styles a plain kbd itself.
- `hr.separator`: For a rule between groups of content, or of controls in a toolbar, that are not sections of their own.
- `div.skeleton`: For the place of content that is loading when its shape is known: a line of text, an avatar. Avoid: Nothing about the content's shape is known, or one action is waiting → `ui-spinner`: A spinner says something is busy without promising a shape.
- `div.alert`: For a message that stays in the page's flow until its cause is gone: an error summary over a form, a warning before an action, a notice about the page. Avoid: The message reports what just happened and may go by itself → `section.toasts`: A toast is shown over the page and moves nothing in it.
- `nav.breadcrumb`: For the path from the top of a site to the current page, above its heading, where pages sit more than two levels deep.
- `nav.pagination`: For moving one page at a time through a long list or a set of search results.
- `div.item`: For a row in a list of things that each have a title, a line of description and actions of their own: a member, a file, a setting. Avoid: The rows are named entries a person scans in columns and opens → `table.index`: An index lines its columns up and keeps each row one control tall.
- `div.empty`: For a list, a table or a page that has nothing to show yet: say why, and give the action that fills it. Avoid: The content is on its way → `div.skeleton`: A skeleton holds the content's place while it loads.
- `form.form`: For a form of several fields and field groups, with an optional error summary first and its actions last.
- `dialog.drawer`: For details, settings or filters the person opens over the page's end edge and closes again, with the page still in view beside them. Avoid: The person must answer one short question before going on → `dialog.dialog`: A centred dialog holds the eye on the question.
- `section.toasts`: For a short message about something that just happened (a save, a copy, a failure the person can retry), shown over the page without moving it. Avoid: The message must stay on the page until its cause is fixed → `div.alert`: An alert stays in the flow where the problem is.
- `article.sheet`: For a reference page of labelled parts on the twelve columns: a component's sheet, a token group, a story.
- `table.index`: For a list of named entries a person scans and opens on a sheet's columns, one control tall a row: a layer's index, a token table. Avoid: The list is long and each row should show a live preview of what it names → `block-index`: The block filters the rows and draws each row's preview.
- `span.tag`: For a name in the mono face inside a line of text or a table cell: a token, a tag, a file. Avoid: The word is an item's status, stable or experimental → `span.status`: The status draws the circle that tells the two apart. Avoid: It is a number → `span.count`: A count sets the figures in a pill of tabular numerals.
- `span.status`: For an item's status, stable or experimental, in an index row or beside its name.
- `span.count`: For the number of entries beside a heading or a group's name in an index.
- `ul.grid`: For a list of cards or exhibits of equal weight that fill the width in as many columns as fit. Avoid: Each entry is a row with a title, a description and actions → `div.item`: An item reads as one row; the grid's cells read as cards.
- `section.story`: For a short argument on a sheet: a lede, a figure with its caption, a formula and code.
- `div.specimens`: For live exhibits of a component on a sheet's columns, three to a row, at several text sizes, each with an optional caption.
- `div.preview`: For a live specimen shown with the row that names it: in flow on block-index's stage, or as a popover anchored to the row. Avoid: The exhibits are the page's own subject → `div.specimens`: Specimens stand on the sheet's columns, not beside a row.

**Blocks**
- `block-jig`: For the page that tunes the system's constants against the real components and hands back a change set: the jig, and the site's Tune.
- `block-trigger`: For a page with no bar of its own that needs one panel within reach from anywhere: a tool laid over another page. Avoid: The page has a bar or a header that can hold a button → `ui-popover`: A popover opened from the bar stays where people look for it, as the site's Settings does.
- `block-index`: For a long index a person filters by typing, each row showing a live preview of what it names: the site's Home and Show everything. Avoid: The list is short and its rows need no preview → `table.index`: The pattern is the same table with no script.
- `block-command`: For a palette of an application's commands that a person opens by a shortcut or a button and filters by typing. Avoid: A button opens a few actions to pick from → `ui-menu`: A menu shows every action at once, with no typing.
- `block-nav-menu`: For a site's top navigation whose sections open panels of links: the site's bar and the demo's header.

**Shells and private components**
- `shell-app`: For the frame of an application page: a sidebar of navigation, docked or a rail, an optional header and the main content.
- `block-trigger-handle`: As the handle part of block-trigger only: the square a person drags and presses.
- `shell-app-sidebar`: As the first child of shell-app only, for the page's navigation: a head, a body that scrolls and a foot.

## 6. Picks, not confirmed

- A private component requires `status` and `use`, as its owner does.
- A layer's `avoid` may name any existing kit tag, pattern selector or choice option (`LayerAvoid`). It does not need a choice that holds both.
- The catalog lists private components under their owner and gives them no entry of their own.
- The catalog's pattern entries carry `id` beside `selector`, because `readBy` names patterns by id.
- A block's `load.css` is its own stylesheet only, as the index gives it. The md line spells out the full order: what it uses, then private, then own.
- The leak line no longer checks the layers' property names (section 2).
- The site prints no Use part on a pattern, block or shell sheet. The brief asked for status only, so a layer's `use` is read in the catalog alone.
- Each of the 31 `use` sentences and 18 `avoid`s (section 5).

## 6b. Conflicts and findings for the user

- `span.badge`'s existing note says a tag, a status and a count "are all this pattern". Its new `avoid` sends a mono name to `span.tag`, as `span.tag`'s own note already does. The two notes disagree.
- The components' leak loop in `check.mjs` searches the raw JSON text. A `behaviour` sentence that holds a double quote is escaped there, so it could never be found. The layers' loop reads the parsed strings.
- The component allow-list line now also fails on a stray key in a layer entry, under a message that names components.

## 7. What is now false in `docs/STATE.md`

- "The envelope (stage 4a, L-016)": "Nothing is required that was optional and no status is written". `status` and `use` are now required on every pattern, block, shell and private manifest, and all carry `experimental`.
- "The site from the index (stage 5c, L-020)": "Left: its `expected()` still writes an empty status for patterns …, so it fails falsely once one carries a status (4d)". Fixed for patterns; token groups still carry none, by D52.
- "The index (stage 5a, L-018)": "the catalog takes its components from it". It now takes its patterns, blocks and shells as well.
- Known gaps, "The site and the index block": "status is empty for patterns, blocks, shells and token groups, whose manifests have no `status`". Only token groups are left.
- "Next", item 3: 5b and 4d are now built (L-045); 4b, 6b, 6c and G remain.
- The `check:static` count: 377 passes on this tree.

## Added by the orchestrator

- At 400px "experimental" broke mid-word ("experim / ental") in every index's Status column: the column was 1 of 10 columns beside and 2 of 12 folded, sized for "stable". The index's spans in `site/pages.mjs` are now `beside: [3, 5, 2], folded: [3, 6, 3]`, and `scripts/site-check.mjs`'s own copy matches (its grid walk was red in three engines with only one changed). Measured at 400px in Chromium: the column is 97.5px against the word's 95.6px with its insets; both scale with F, so the fit holds at every text size. Read on the dev server at 400px.

## 8. Not done

- No Use part on the layer sheets (section 6).
- `kit/CLAUDE.md` is at 60 of 60 lines and nothing in it became false, so it was left alone.
- `docs/vocabulary.json` and `docs/loops/route-trial/tasks.json` hold no name that moved, so they were not touched.
- Screenshots were taken in Chromium only.
