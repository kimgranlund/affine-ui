# type-roles: the result

The first two stages of the schema proposal the user approved on 2026-11-23 ("Yes, build both"): a vocabulary, and a token manifest schema with system, layers and guidance, filled completely for typography and colour, with the envelope (system and layers) on every group. No size, face, weight or colour value changed; nothing in code was renamed.

## What was built

- `docs/vocabulary.json`: 36 terms, in the context-system skill's template shape with three additions (`status`, and per concept `schema` and `rename`). It is registered in `docs/registry.ts` as maintained. A JSON document holds its status in a top-level `status` field, which the records line now reads (`.md` documents keep their third line).
- `tokens/manifest.ts`: `TokenGroup.system` (required), `layers`, `guidance`, and in the type group `roles`, `modifiers` and `faces`. The constants `SYSTEMS`, `LAYERS` and `TOKEN_KINDS` are exported for the check. Every field is documented in the file. No existing field changed: `note` stays as the input's reason, with `fallback:` inside it.
- Guidance is a group-level block, `guidance: TokenGuide[]`, keyed by token name, not fields on each constant line. That keeps each `constants` and `derived` line the stylesheet's mirror, and it keeps the merge with the showcase lane clean: every one of the seven shared manifests got only an appended block before `});`, with 0 deleted or changed lines (`git diff --stat`: additions only).
- The type manifest: the six roles, the kicker and subtitle modifiers, four faces, and guidance on all 36 tokens.
- The colour manifest: three layers, and guidance on all 38 tokens: 24 aliases in two entries, the 11 roles, the focus ring and the two face stacks.
- Geometry and motion: `system` and `layers` on all seven groups, plus `what` and `use` on 13 tokens. Those are `--control-height`, `--slot`, `--margin`, `--gutter`, `--border` and `--row-gap` (control); `--control-radius`, `--nested-radius`, `--surface-radius` and `--dialog-radius` (radius); `--page-margin` (levels); `--motion-duration` and `--motion-easing` (motion). `small`, `tiers` and `shell` have layers only.
- In total, 87 tokens carry guidance, in 41 entries.
- `scripts/token-schema.mjs` (new): the rules as pure functions, with no Node import, so the browser test imports `roleSizes`.
- `scripts/check.mjs`: eight new static lines and the records line extended to JSON.
  - In `tokens`: four tree lines (the schema, the colour pairs, the type roles, alias reads in `kit/components`) and one fixtures line with 39 fixtures.
  - In a new `vocabulary` section: shape, closure, and one fixtures line with 17 fixtures.
- `scripts/CLAUDE.md`: the file list names `token-schema.mjs`; the coverage list gains the token-schema sentence and the vocabulary line; records says `.md` or `.json`. 55 of 60 lines.
- `kit/test/type-roles.test.js` (new, listed after `fonts` in `kit/test/suite.js`): one browser line per engine.
- `scripts/lib.mjs`: `tokenCatalog()`, and `catalogFrom` takes an optional `tokens`. `catalog()` passes the token groups, and `catalogText` writes "## Type" and "## Colour" between "What goes inside what" and "Components". `siteHtml` was not touched.
  - `kit/catalog.md` grows by 44 lines (1,931 to 1,975): Type has 18 lines with a 6-row table, 2 modifier lines and a faces line; Colour has 26 lines with 3 layer lines, a 12-row role table and 2 alias lines.
  - `kit/catalog.json` gains `type` and `color` keys (+619 lines). The leak line still holds: no `class`, `tokens` or `note` key, and no component's token or property name.
- `tokens/CLAUDE.md`: two Consume lines (set text with a role; where guidance lives). 51 non-blank lines, within the budget of 60.

## The new fields, with one example each

```ts
system: "color",                                   // TokenGroup.system: 'color' | 'type' | 'geometry' | 'motion'
layers: [{ id: "semantic", name: "Aliases and roles", what: "…", setBy: ["kit", "page"], readBy: ["tokens", "components", "pages"] }],
guidance: [{ tokens: ["--color-edge"], layer: "semantic", kind: "role", scales: "none", decision: "D26",
  what: "A control's border: neutral 7.", use: "The border of a button, an input, a select, a popup and a dialog.",
  avoid: [{ when: "a line between rows or parts", instead: "--color-line" }],
  on: ["--color-paper", "--color-bench"], pairs: ["--color-edge on --color-paper", "--color-edge on --color-bench"] }],
// TokenGuide also takes question ("Q9" on --color-on-accent). kind is one of TOKEN_KINDS: scale-step, alias, role, ring, face, input, helper, size, line-height, length, factor, time, easing.
roles: [{ id: "title", name: "Title", class: "t-title", size: { token: "--text-title", line: "F + 2" }, lineHeight: "size + leading",
  face: { plain: "inter", fonts: "inter" }, weight: { plain: "600", fonts: "600" }, tierMultiplied: false, elements: ["h2", "h3", "span"],
  sizes: { sm: 14, md: 16, lg: 18 }, what: "…", use: "…", avoid: [{ when: "a heading between sections of a prose page", instead: "subheading" }] }],
modifiers: [{ id: "kicker", name: "Kicker", class: "t-kicker", on: ["label"], sets: { color: "var(--color-muted, dimgray)", weight: "500", tracking: "0.16em", transform: "uppercase", face: "ibm-plex-mono" }, elements: ["span", "p"], what: "…", use: "…",
  avoid: [{ when: "the only heading of a section", instead: "title", why: "a kicker sits beside a name; it is never a heading by itself" }] }],
faces: [{ id: "ibm-plex-mono", name: "IBM Plex Mono", family: "\"IBM Plex Mono\", ui-monospace, Menlo, monospace", token: "--font-mono", declaredIn: "tokens/fonts.css", source: "Google Fonts, imported by tokens/fonts.css", weights: [400, 500], usedBy: ["kicker"], what: "…", use: "…" }],
```

- In the catalog (`kit/catalog.json`), the same data is renamed away from the leak list:
  - A role is `{ id, name, markup: "ty t-title", line, at14, lineHeight, weight, face, tracking?, tierMultiplied, elements, what, use, avoid? }`.
  - A modifier is `{ id, name, markup, on, sets, elements, what, use, avoid? }`.
  - A colour role is `{ name, kind, value, what, use, avoid?, on? }`.
  - An alias entry is `{ names, what, use, avoid? }`.
- For the site lane: read the manifests (`siteData().tokens`) or `catalog.type` and `catalog.color`.

## The vocabulary

Rename counts come from `docs/loops/type-roles/probes/counts.mjs <repo>`; the file is written by `docs/loops/type-roles/probes/vocab.mjs <repo>`, which runs it. Each touch in the JSON carries its regular expression, so the count can be rerun. They cover every text file except `node_modules`, `dist`, `docs/loops`, the generated catalog and token files, and the vocabulary itself. "kit" is the files at `kit/`'s own root (`kit/manifest.ts`, `kit/CLAUDE.md`, `kit/choices.ts`).

| Term (id) | Accepted label | Replaces (hidden) | Where the rename must touch | Count |
|---|---|---|---|---|
| token-layer | token layer | layer | — | — |
| primitive-layer | primitive | — | — | — |
| semantic-layer | semantic | — | — | — |
| implementation-layer | implementation | — | — | — |
| component-property | component property (alt: public name) | component token | — | — |
| constant | constant | — | — (maps to layers with exceptions: colour roles, `--border`, `--tier` and motion are semantic constants) | — |
| derived-token | derived token (alt: derived) | — | — (helper lines `--f-*`, `--s-*` are derived and primitive) | — |
| colour-alias | colour alias (alt: alias) | — | — | — |
| colour-role | colour role | role | — | — |
| scale-step | scale step | — | — | — |
| token-kind | token kind | — | — | — |
| system | system | — | — | — |
| token-group | token group (alt: group) | — | — | — |
| kit-layer | kit layer | layer | — | — |
| cascade-layer | cascade layer (alt: @layer) | layer | — | — |
| pattern | pattern | recipe | the word "recipe(s)": kit/recipes 645, kit/test 391, scripts 133, docs 33, site 30, kit/blocks 15, kit 12, demo 9, kit/components 9, (root) 7, kit/core 4, tokens 3, kit/shells 2 · the path `kit/recipes`: scripts 27, kit/recipes 26, kit/test 23, demo 5, (root) 3, docs 3, kit 3, kit/core 2, site 1 · `recipe-<id>`: kit/recipes 525, kit/test 161, scripts 4 · `RecipeManifest`/`defineRecipe`: kit/recipes 51, kit 4, docs 1 | 1,293 in 115 files; 93 in 61; 690 in 70; 56 in 27 |
| apg-pattern | APG pattern | (field `a11y.pattern`; proposed `a11y.apgPattern`) | objects in manifests: kit/components 24, scripts 1 · the field named in code and docs: scripts 20, kit/components 2, docs 1, kit 1 | 25 in 25 files; 24 in 6 |
| type-role | type role | role | — | — |
| aria-role | ARIA role | role | — | — |
| purpose | purpose | prop role, role (field `Prop.role`) | values in manifests: kit/components 176, kit/blocks 3 · code that reads `p.role`: scripts 6, site 1 | 179 in 42 files; 7 in 4 |
| container-level | container level (alt: level) | — | — | — |
| aria-level | aria-level | — | — | — |
| tier | tier (alt: space tier) | — | — (first tier: see Found) | — |
| component-kind | component kind | kind | — | — |
| contrast-kind | contrast kind | kind | — | — |
| page-kind | page kind | kind | — | — |
| component-status | component status | status | — | — |
| document-status | document status | status | — | — |
| note | note | — | — | — |
| guidance | guidance | — | — | — |
| what | what | — | — | — |
| use | use | — | — | — |
| avoid | avoid | — | — | — |
| input | input | — | — | — |
| example | example | — | — | — |
| specimen | specimen | — | — | — |

The counts of "recipe" are broad, because the word appears in prose and in property stems (`--recipe-dialog-bg`). The later lane should take the four queries in this order: path, then type names, then keys and stems, then prose.

## Guidance to confirm

These sentences are my wording of the user's intent, or my reading of how the code uses each item. The ones the user dictated (six roles; Display multiplied, one per page; card and dialog heading is Title; labels, help and nested text are Label; Inter Tight 800 for Display only; the kicker's description; a reference sheet uses label, body and Display; the role table of D26 and D34) are not listed. 60 items.

Typography (28)
1. Display `what`: "The largest role, and the only one a tier multiplies."
2. Display `avoid`: "a second large line on the same page", instead Heading.
3. Heading `what`: "A section's heading on a prose page."
4. Heading `use`: "Headings of a page to read (a guide, an article), under its Display."
5. Heading `elements`: h1, h2.
6. Sub-heading `what` and `use`: one step under Heading on a prose page; the second level of headings.
7. Title `use`: also "the name of a block of controls (a form layout)", as the demo uses it.
8. Title `avoid`: a heading between sections of a prose page, instead Sub-heading.
9. Body `what` and `use`: running text at the scope's size; paragraphs and the text of a row.
10. Body `avoid`: a label, help text or text inside a control, instead Label.
11. Label `avoid`: running text, instead Body.
12. Kicker `on`: Label only, which is every use found today.
13. Kicker `use`: "the kind of thing a heading names" is my addition to "a sheet number, a part label".
14. Kicker `avoid`: as the only heading of a section, instead Title.
15. The subtitle modifier is a class the brief does not name. Its existence is forced by the both-ways class check; its `what` ("Muted text beside a name") and `use` ("One line under a heading or a title …") are mine. Its `on` (body, title, label) is from the jig and the demo.
16. Faces: Inter's `use` ("A component reads no face but the mono one").
17. Faces: Inter Tight's `what` and `use`.
18. Faces: IBM Plex Mono's `use`.
19. Faces: System UI's `what` ("the reset's fallback when `tokens.color.css` is not linked").
20. The type constants' guide: "Change one only to retune the whole scale", and its avoid (instead `--text-body`).
21. The helper lines' guide: "Read only by the sizes of this group."
22. `--leading` use.
23. `--text-display` avoid: inside a card or dialog, instead `--text-title`.
24. `--text-title` use: the card and the dialog, drawer, alert and empty recipes.
25. `--text-body` use.
26. `--text-label` use: which components read it.
27. `--text-*-sm` and `--text-*-lg` uses.
28. `--line-*` use: set beside the size; never on an element that declares `--F`.

Colour (19)
29. Layers: the primitive layer is "Scales", outside the manifest.
30. Layers: the face stacks sit in the semantic layer of the colour group (see Found).
31. Neutral aliases `use` ("A page's own stylesheet may read a step; a component never does"), and avoid instead `--color-line`.
32. Accent aliases `use` and avoid.
33. Paper `use`: the page, the App Shell, text controls, lists, menus, popovers, tooltips.
34. Paper `avoid`: a raised surface or a button's face, instead bench.
35. Bench `use`: card, dialog, drawer, alert, a button's face, kbd; avoid: the page ground.
36. Ink `use` and avoid: secondary text, instead muted. `on` includes track (the avatar, the badge), which is not measured.
37. Muted `use`: help, subtitle, kicker, a table's secondary column. `on` includes tint, not measured.
38. Line `use`: separator, table rules, card border, tab-list rule, menu separator. Avoid: a control's border, instead edge.
39. Edge `use`: button, input, select, popup and dialog borders. Avoid: between rows, instead line.
40. Accent `use`: the solids listed. Avoid: a selected ground, instead tint; text, instead ink.
41. On-accent `use`, including the note that the switch's knob is not this role.
42. Tint `use` and avoid: a solid, instead accent.
43. Bad `use`: error text, an invalid border, a bad alert or toast.
44. Track `use` and avoid: a border, instead edge.
45. The focus ring's `kind: "ring"`, a twelfth semantic colour outside the eleven roles, and its `use`.
46. `--font-body` `use`.
47. `--font-display` `use` and avoid.

Geometry, motion and words (13)
48. `--control-height` use.
49. `--slot` use.
50. `--margin` use.
51. `--gutter` use.
52. `--border` use.
53. `--row-gap` use.
54. `--control-radius` use.
55. `--nested-radius` use.
56. `--surface-radius` and `--dialog-radius` uses.
57. `--page-margin` use. `--nested-radius` has `scales: "fixed"` (3px at every size); every other length has `F`.
58. `--motion-duration` and `--motion-easing` uses.
59. The vocabulary's proposed field names for the later lane: `a11y.apgPattern` and `Prop.purpose`. The brief settled "purpose" as the label; the field spelling is the lane's.
60. Heading and Sub-heading `avoid` on a reference sheet: instead Label (the user named the sheet's three sizes; which one replaces a heading there is mine).

## Found (recorded, not changed)

- **Faces live in the colour group.** `--font-body` and `--font-display` are declared in `tokens/color/color.css` and its manifest. They belong to the typography system, and `--font-mono` is declared in no token file. The type group's `faces` point at them.
- **The kicker's colour lives in a type class.** `.t-kicker` and `.t-subtitle` set `color: var(--color-muted, dimgray)` in `tokens/type/type-roles.css`.
- **A second modifier.** `.t-subtitle` exists, and the user never named it. It is in the manifest because every `.t-*` class must be a role or a modifier.
- **Display is used by the jig only.** `t-display` appears in `kit/blocks/jig/jig.js` and `jig/jig.src.html`, never in the demo or the site.
- **The site names its pages with Heading.** `site/pages.mjs:116` puts the page's name on `h1.ty.t-heading`, not Display. The user's rule is Display for the name of a page; the site is also a reference sheet, which the user says uses label, body and Display.
- **The site puts the kicker alone on a heading.** `site/pages.mjs:112` gives a part's label `h2.ty.t-label.t-kicker`, which conflicts with "never a heading by itself".
- **The jig keeps its own copy of the role classes.** `jig/jig.src.html` lines 23 to 37 define `.host .t-*` with its own colours (`var(--muted)`), so a change to `type-roles.css` does not reach it.
- **Inter is named and not loaded.** The body stack names Inter first, but only `fonts.css` imports it. Without `fonts.css`, text is Inter only where the device has it installed.
- **The first tier's name.** It is "Product" in every file: `tier="product"`, `.tier-product`, the tiers manifest, `docs/model.md:74`. It is also written "tier 1" (`docs/model.md:116`) and described as "application screens" (`kit/blocks/jig/jig.js:305`), "An app screen" (`kit/components/tier/tier.manifest.ts:17`) and "a product screen" (`kit/blocks/jig/jig.js:218`).
  - I searched every line that names the Content and Brand tiers, plus `docs/decisions.md` D9 to D11 and `docs/loops`. No second proper name was found, and none is picked.
- **No manifest token is a scale step.** The kind `scale-step` names only the palettes file's names.
- **`constants`/`derived` is not primitive/semantic.** Colour roles, `--border`, `--tier` and the motion tokens are semantic constants; the type helpers `--f-*` and `--s-*` are primitive derived tokens.
- **A page reads an alias.** `demo/index.html:76` reads `var(--accent-11)` for its links. That is allowed for a page; it is unmeasured (STATE says so).
- **Colour pairs that are drawn and not measured, now visible in `on`.** Ink on track (avatar, badge) and muted on tint (page recipes).
- **No component reads an alias or a scale step.** Recipes, blocks and shells pass too (the reads query found none), but the new line covers `kit/components` only, as the brief asked.
- **`.t-title` is set on an `<a>` in the site** (`site/index.html:13`, the brand link). The role is used as a look there, not as a heading.

## Reads: which kit stylesheets read each semantic token

- The query is `node docs/loops/type-roles/probes/reads.mjs <repo>` (the tier search is `probes/tiers.mjs`): `var(<name>` followed by `,` or `)`, comments stripped, over `kit/components/**/*.css` and the CSS of recipes, blocks and shells.
- Aliases are left out: none is read by any kit stylesheet. The `--text-*-sm`/`-lg` sizes, `--leading` and the `--f-*`/`--s-*` helpers are read by `type-roles.css` and the type tokens only.
- Columns: Token | Components | Recipes, blocks, shells | Components by name | The others.

| Token | Comp. | Others | Components | Recipes, blocks, shells |
|---|---|---|---|---|
| `--text-label` | 7 | 9 | avatar button field field-group input number textarea | block-command recipe-badge recipe-count recipe-index recipe-item recipe-kbd recipe-specimens recipe-story recipe-tag |
| `--text-body` | 4 | 1 | avatar disclosure otp tab | recipe-sheet |
| `--text-title` | 1 | 5 | card | recipe-alert recipe-dialog recipe-drawer recipe-empty recipe-story |
| `--text-subheading` | 0 | 0 | none | |
| `--text-heading` | 0 | 1 | none | recipe-story |
| `--text-display` | 0 | 0 | none | |
| `--line-label` | 2 | 2 | field field-group | block-command recipe-item |
| `--line-body` | 3 | 9 | disclosure tab textarea | block-nav-menu recipe-badge recipe-count recipe-index recipe-item recipe-kbd recipe-skeleton recipe-table recipe-tag |
| `--line-title` | 1 | 4 | card | recipe-alert recipe-dialog recipe-drawer recipe-empty |
| `--color-paper` | 14 | 3 | checkbox combobox date-picker hover-card input listbox menu number otp popover radio select textarea tooltip | recipe-grid recipe-toast shell-app |
| `--color-bench` | 3 | 12 | button card input | block-nav-menu block-trigger recipe-alert recipe-badge recipe-dialog recipe-drawer recipe-empty recipe-item recipe-kbd recipe-preview recipe-story shell-app |
| `--color-ink` | 24 | 16 | avatar button calendar carousel checkbox combobox date-picker disclosure field-group hover-card input listbox menu menu-item number option otp popover radio select tab textarea tooltip tree-item | 16 |
| `--color-muted` | 17 | 16 | calendar card combobox date-picker disclosure field field-group input menu-item number option otp select tab textarea tree-item treegrid | 16 |
| `--color-line` | 5 | 12 | card input menu splitter tabs | recipe-alert recipe-badge recipe-empty recipe-grid recipe-index recipe-item recipe-kbd recipe-separator recipe-sheet recipe-specimens recipe-table shell-app |
| `--color-edge` | 16 | 12 | button calendar card carousel combobox date-picker hover-card input listbox menu number otp popover select textarea tooltip | block-nav-menu block-trigger recipe-breadcrumb recipe-count recipe-dialog recipe-drawer recipe-index recipe-pagination recipe-preview recipe-story recipe-tag recipe-toast |
| `--color-accent` | 9 | 4 | button calendar carousel checkbox otp progress radio slider switch | recipe-badge recipe-status recipe-story recipe-table |
| `--color-on-accent` | 4 | 0 | button calendar checkbox radio | |
| `--color-tint` | 7 | 3 | button calendar listbox menu-item option tab tree-item | block-nav-menu recipe-badge recipe-index |
| `--color-bad` | 9 | 4 | combobox date-picker field input listbox number otp select textarea | recipe-alert recipe-badge recipe-form recipe-toast |
| `--color-track` | 5 | 5 | avatar carousel progress slider switch | block-nav-menu recipe-badge recipe-pagination recipe-skeleton recipe-toast |
| `--focus-ring` | 23 | 6 | button calendar carousel checkbox combobox context-menu date-picker disclosure grid input listbox number otp radio select slider splitter switch tab tab-panel textarea tree treegrid | block-index block-nav-menu block-trigger recipe-breadcrumb recipe-pagination recipe-toast |
| `--font-mono` | 3 | 6 | number otp textarea | recipe-count recipe-index recipe-specimens recipe-story recipe-table recipe-tag |
| `--font-body`, `--font-display` | 0 | 0 | none (`reset.css` and `fonts.css` read them) | |

The `use` sentences name jobs, not counts, because a count goes stale with the next component and nothing holds it. Stage 3's generated `reads` would own the numbers.

## Red then green

- **tokens, the tree line** (`tokens: the schema holds …`).
  - Title's weight set to 700 in `type.manifest.ts`: FAIL, "title: weight {"plain":"700","fonts":"700"}, the stylesheets give 600 without fonts.css and 600 with it".
  - `"--color-bad on --color-paper"` dropped from bad's pairs: FAIL, "contrast "--color-bad on --color-paper": the pairs of --color-bad do not list it".
  - Each file was restored; the line is green again.
- **tokens, the fixtures line**: 31 fixtures, each breaking one rule in memory, each printing its problem, among them:
  - a group with no system, a system not in the list, layers out of order, a layer the group lacks;
  - guidance on a missing token, a token listed twice, a colour token with no guidance, a semantic token without `use`;
  - an avoid naming no token, or a geometry token from the colour group; a question not open;
  - a pair not in contrast, a pair its fg omits, a contrast fg that is no role, a ground missing from `on`;
  - a role class missing from `type-roles.css`, a `type-roles.css` class no role names;
  - a wrong size line, a size token that is not derived;
  - a CSS weight of 700, fonts.css giving Display 900, fonts.css wiring Title to the display face;
  - a size at 14px off the model, a second tier-multiplied role;
  - the kicker's weight; a face stack, weights or usedBy off;
  - a component reading `--accent-11`, a component reading `VAR( --Violet-9, red)` (upper case and spaced);
  - and, staying green, a scale step only inside a comment.
- **tokens, after the split into four lines**: `var(--accent-11)` added to `kit/components/card/card.css` gives FAIL on the alias line, "kit/components/card/card.css reads --accent-11". Restored, no diff.
- **Fixtures added after review** (8 in tokens, 4 in the vocabulary):
  - a decision not in `decisions.md`, a kind outside `TOKEN_KINDS`, a layer id outside the stack;
  - a role's avoid naming no role, a modifier on no role, five roles;
  - a role with no pair, a pair that does not name its token;
  - an undeclared scheme, a missing definition, no evidence, a malformed rename.
- **records, a .json the registry lacks**: `docs/extra.json` added gives FAIL, "docs/registry.ts and the files under docs/ differ (… only in the second: extra.json)". Removed.
- **records** (`docs: every document (.md or .json) …`): the vocabulary's `status` set to `"maintained"` gives FAIL, "vocabulary.json: its status field is "maintained", the registry says "Status: maintained."". Restored.
- **vocabulary, shape**: a broader link to `nope` gives FAIL, "primitive-layer: broader names nope, which is no concept". Its fixtures line has 13 fixtures:
  - an id used twice, an id with a capital, a broader or a narrower link to no term;
  - a label accepted twice (case-insensitive), a retired label another accepts;
  - a missing evidence path, an evidence line past the end, an unknown field;
  - a schema field, value or type the file lacks, a schema file other than the two.
- **vocabulary, closure**: `"field": "Prop.role"` changed to `"Prop.purpose"` gives FAIL, "purpose: kit/manifest.ts Prop has no field purpose". Restored.
- **browser** (`type roles: size, line height, weight and family …`):
  - The test: each role at sm, md and lg in scopes of 10, 14 and 22px and in a Brand tier at 14px (F = 18, tier 2), plus the kicker, without and with `fonts.css`. Expected sizes come from `roleSizes` (docs/model.md's rules, not the stylesheet); weights, faces and the kicker's values come from `kit/catalog.json`.
  - Red: the `.ty` line height changed to `+ 1px` and rebuilt, run with `--only type-roles`: FAIL in Chromium, Firefox and WebKit ("without fonts.css at 10px, tier 1: [role, scale, size, line height, weight, family]: expected …").
  - Restored and rebuilt (no diff): pass in all three.

## Checks

- `npm run build`: done.
- `npm run check:static`: all checks passed.
- `node scripts/check.mjs --only type-roles,fonts,tokens` (the flag takes kit/test file names: `tokens`, `fonts` and the new `type-roles` are files): every line passed in Chromium, Firefox and WebKit. The only FAIL of the first run was the catalog leak line, which caught `--button-bg` in a layer sentence; that was reworded and is green.
- The full `npm run check` on this tree (2026-11-23, after the review fixes; other lanes' checks were running beside it): "all checks passed", exit 0.
  - 6,430 passes: Chromium 2,024, Firefox 2,023, WebKit 2,023, Chromium one over by design.
  - No FAIL, no skip, no stale.

## For the orchestrator

- Shared files this lane touched:
  - `scripts/check.mjs`: new block after the fonts line, the records line, the vocabulary section.
  - `scripts/lib.mjs`: `tokenCatalog`, `catalogFrom`, `catalog`, `catalogText`; not `siteHtml`.
  - `scripts/CLAUDE.md`, `docs/registry.ts` (one row and the comment), `kit/test/suite.js` (`type-roles` after `fonts`), `tokens/CLAUDE.md`.
  - The seven shared token manifests: an appended block each, no other line.
- `docs/STATE.md` needs:
  - "Works": the vocabulary, the token schema and the type and colour guidance.
  - "Not verified": the guidance sentences are unconfirmed (the list above); faces are not rendered.
  - "Known gaps": the Found items worth keeping (the site's Heading for page names and the kicker on an `h2`, the jig's copy of the role classes, faces in the colour group).
  - The register: the guidance and vocabulary picks, as a question, if the orchestrator puts them to the user.
- The root `CLAUDE.md`: no change is needed; `tokens/CLAUDE.md` points at the guidance and the vocabulary.
- `docs/decisions.md`: the schema, the two-label renames and the JSON status field may deserve an entry (D36?). That is the orchestrator's.
- Merge with showcase: its `tokens/grid/` manifest needs `system: "geometry"` (and `layers`), or the schema line fails.

## Not done, or not verifiable here

- **The first tier's second name**: the brief's premise of two names did not hold in this tree. Only "Product" (and "tier 1" and descriptions) was found.
- No code was renamed (recipe to pattern, `a11y.pattern`, `Prop.role`); that is the later lane's, with the counts above.
- Generated `reads` (stage 3) was not built; the query and its result are above.
- Guidance on the remaining geometry tokens (`small`, `tiers`, `shell` and the rest of control, radius and levels) waits for a later lane.
- **Fonts.** The browser line proves the declared stacks and weights, not the drawn faces: the check answers Google Fonts with an empty sheet, so no Inter Tight or IBM Plex Mono was rendered.
- **Pairs not measured.** `on` lists grounds that are not measured, such as ink on track and muted on tint. No line requires every `on` ground to have a pair.
- **Count lines.** The type check requires exactly six roles and Display alone multiplied. The colour check does not count the eleven roles.
