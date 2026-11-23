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
| pattern | pattern | recipe | the word "recipe(s)": kit/recipes 672, kit/test 397, scripts 166, site 57, docs 33, kit/blocks 15, kit 12, demo 9, kit/components 9, tokens 8, (root) 7, kit/core 4, kit/shells 2 · the path `kit/recipes`: scripts 33, kit/recipes 26, kit/test 23, demo 5, (root) 3, docs 3, kit 3, kit/core 2, site 1 · `recipe-<id>`: kit/recipes 551, kit/test 159, scripts 4 · `RecipeManifest`/`defineRecipe`: kit/recipes 51, kit 4, scripts 4, docs 1 | 1,391 in 120 files; 99 in 62; 714 in 70; 60 in 28 |
| apg-pattern | APG pattern | (field `a11y.pattern`; proposed `a11y.apgPattern`) | objects in manifests: kit/components 24, scripts 1 · the field named in code and docs: scripts 28, kit/components 2, docs 1, kit 1 | 25 in 25 files; 32 in 7 |
| type-role | type role | role | — | — |
| aria-role | ARIA role | role | — | — |
| purpose | purpose | prop role, role (field `Prop.role`) | values in manifests: kit/components 177, kit/blocks 3 · code that reads `p.role`: scripts 6, site 1 | 180 in 43 files; 7 in 4 |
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

These are every sentence of the manifests that is wording and not a fact read from a stylesheet or a decision record, generated by `docs/loops/schema-fix/guidance.mjs`: 175 items (type 77, color 49, geometry 43, motion 6). The ones the user dictated (six roles; Display multiplied, one per page; card and dialog heading is Title; labels, help and nested text are Label; Inter Tight 800 for Display only; the kicker's description; a reference sheet uses label, body and Display; the role table of D26 and D34) are among them and not marked. An item with "The tree disagrees" names what the tree shows against the sentence; the sentence and the pages are unchanged.


### Typography

**type**

1. type, layer primitive: name "Steps and helper lines"; what "The constants that place each role on the scale, and the text size and slot of the sm, md and lg scales (`--f-md`, `--s-md` …), which nothing outside this group reads."
2. type, layer semantic: name "Sizes and line heights"; what "The size of each role at sm, md and lg, the leading, and the line heights of label, body and title. `type-roles.css` reads them for the role classes; component stylesheets read the md ones directly."
3. type, layer implementation: name "Component properties"; what "A component's own text properties (D25), whose defaults read a size here: a field's label size defaults to `var(--text-label, …)`. Described here only; each is in its component's manifest."
4. --title-step … --text-floor (8), what: "The steps and offsets that place each role on the scale; each is an input with its reason in its note."
5. --title-step … --text-floor (8), use: "Change one only to retune the whole scale, in `type.css` and this manifest together. Nothing outside this group reads them."
6. --title-step … --text-floor (8), avoid: "sizing text in a component or a page", instead --text-body (why: "a step is a difference, not a size")
7. --f-sm … --s-lg (6), what: "The text size and the slot of the sm, md and lg scales: F − 2, F and F + 2, and S at each."
8. --f-sm … --s-lg (6), use: "Read only by the sizes of this group."
9. --f-sm … --s-lg (6), avoid: "a page or a component needs a text size", instead --text-body
10. --leading, what: "The space a line adds to its text: S − F, F − 8 at the scope's size."
11. --leading, use: "A role's line height is its size plus this (`.ty` sets it). Add it to a size when text is set without a role class and has no line token of its own." **The tree disagrees:** no kit stylesheet reads `--leading`: only `type-roles.css` (`.ty`) and `type.css` (the `--line-*` tokens) do.
12. --text-display, what: "The Display size: tier × (4F − 26), at least the heading plus twice the role gap."
13. --text-display, use: "Read through `class="ty t-display"`; no component reads it."
14. --text-display, avoid: "a heading inside a card or a dialog", instead --text-title (why: "it grows with the tier")
15. --text-heading, what: "The Heading size: S, 2F − 8."
16. --text-heading, use: "Read through `class="ty t-heading"`; the story recipe reads it for its headings."
17. --text-subheading, what: "The Sub-heading size: S − 2, 2F − 10, at least the title plus the role gap."
18. --text-subheading, use: "Read through `class="ty t-subheading"`."
19. --text-title, what: "The Title size: the body size plus 2px."
20. --text-title, use: "The heading of a card or a dialog: the card and the dialog, drawer, alert and empty recipes read it with `--line-title`."
21. --text-body, what: "The Body size: F, never under the floor."
22. --text-body, use: "Running text. The disclosure, the tab, the OTP and the avatar read it for text at the page's size."
23. --text-label, what: "The Label size: F − 2, never under 9px."
24. --text-label, use: "Labels, help text and text in nested controls: a field's label and help, the small button, an input's kbd, a number's unit and a mono textarea read it."
25. --text-label, avoid: "running text", instead --text-body
26. --text-label-sm … --text-display-sm (6), what: "Each role on the sm scale: the whole scale read at text 2px smaller, so the roles keep their order."
27. --text-label-sm … --text-display-sm (6), use: "Read through the class `sm` beside a role: `class="ty t-body sm"`."
28. --text-label-lg … --text-display-lg (6), what: "Each role on the lg scale: the whole scale read at text 2px larger."
29. --text-label-lg … --text-display-lg (6), use: "Read through the class `lg` beside a role: `class="ty t-body lg"`."
30. --line-label, --line-body, --line-title, what: "The line height of label, body and title text: the md size plus one leading."
31. --line-label, --line-body, --line-title, use: "Set beside the matching size when a component sets text without a role class (`font-size: var(--text-label); line-height: var(--line-label)`). `reset.css` sets `--line-body` on the body; never set one on an element that declares `--F` (the root, a `.scope`, `ui-tier`)."
32. Display (role), what: "The largest role, and the only one a tier multiplies."
33. Display, use: "The name of a page or a brand statement, once per page. With `fonts.css` it is Inter Tight 800 in every tier."
34. Display, elements: h1 (judgement, held by no check)
35. Display, avoid: "the heading of a card or a dialog", instead title (why: "Display grows with the tier; a card's heading must not")
36. Display, avoid: "a second large line on the same page", instead heading
37. Heading (role), what: "A section's heading on a prose page."
38. Heading, use: "Headings of a page to read (a guide, an article), under its Display: `<h2 class="ty t-heading">`." **The tree disagrees:** demo/index.html:95 is `h1.ty.t-heading` with no Display above it, and the demo has a second `span.ty.t-heading`.
39. Heading, elements: h1, h2 (judgement, held by no check)
40. Heading, avoid: "the heading of a card or a dialog", instead title
41. Heading, avoid: "a reference sheet", instead label (why: "a sheet uses three sizes, label, body and Display, and one weight step")
42. Sub-heading (role), what: "A heading one step under Heading, on a prose page."
43. Sub-heading, use: "The second level of headings on a page to read." **The tree disagrees:** demo/index.html has 14 `h2.ty.t-subheading` (the brief counted 16): the demo is a page of components, not "a page to read".
44. Sub-heading, elements: h2, h3 (judgement, held by no check)
45. Sub-heading, avoid: "the heading of a card or a dialog", instead title
46. Sub-heading, avoid: "a reference sheet", instead label (why: "a sheet uses three sizes, label, body and Display, and one weight step")
47. Title (role), what: "The heading of a card or a dialog: the body size plus 2px."
48. Title, use: "A heading outside a kit part is `class="ty t-title"` at a card's or dialog's size; `ui-card` and the dialog, drawer and alert recipes already set their heading part to it. It also names a block of controls (a form layout)."
49. Title, elements: h2, h3, span (judgement, held by no check)
50. Title, avoid: "a heading between sections of a prose page", instead subheading
51. Body (role), what: "Running text, at the scope's own size."
52. Body, use: "Paragraphs and the text of a row."
53. Body, elements: p, span (judgement, held by no check)
54. Body, avoid: "a label, help text or text inside a control", instead label
55. Label (role), what: "The smallest role: F − 2, never under 9px."
56. Label, use: "Labels, help text and text in nested controls, and the labels of a reference sheet. The kicker sits on it."
57. Label, elements: label, span, p (judgement, held by no check)
58. Label, avoid: "running text", instead body
59. Kicker (modifier), what: "A short line in muted, widely spaced capitals, in IBM Plex Mono with `fonts.css`."
60. Kicker, use: "On a label, above a name or beside a part: a sheet number, a part label, the kind of thing a heading names (`class="ty t-label t-kicker"`)."
61. Kicker, elements: span, p (judgement, held by no check) **The tree disagrees:** the site sets the kicker on `h2` (site/pages.mjs `part`); `elements` lists span and p only.
62. Kicker, avoid: "the only heading of a section", instead title (why: "a kicker sits beside a name; it is never a heading by itself") **The tree disagrees:** the site gives every sheet part `h2.ty.t-label.t-kicker` (site/pages.mjs `part`), a kicker as the only text of a heading, and the modifier's `elements` (span, p) lack h2.
63. Subtitle (modifier), what: "Muted text beside a name: the role's own size in the muted colour."
64. Subtitle, use: "One line under a heading or a title that says what the thing above it is (`class="ty t-body t-subtitle"`)."
65. Subtitle, elements: span, p (judgement, held by no check)
66. Inter (face), what: "The body face: every role renders in its stack without `fonts.css`."
67. Inter, use: "`reset.css` sets it on the root. A component reads no face but the mono one."
68. Inter, source: "Google Fonts, imported by tokens/fonts.css; without it, a copy installed on the device, else the next face of the stack"
69. Inter Tight (face), what: "The display face, for Display, Heading and Sub-heading; `color.css` declares `--font-display` as the body stack until `fonts.css` redefines it."
70. Inter Tight, use: "Link `tokens/fonts.css`; only it reads `--font-display`."
71. Inter Tight, source: "Google Fonts, imported by tokens/fonts.css"
72. IBM Plex Mono (face), what: "The mono face: the kicker, and whatever reads `--font-mono` (a number's text, a mono textarea, the OTP, six recipes); `--font-mono` is declared in no token file."
73. IBM Plex Mono, use: "With `fonts.css` it is IBM Plex Mono; without it a component reads `--font-mono` with its own monospace fallback, and a page may set its own."
74. IBM Plex Mono, source: "Google Fonts, imported by tokens/fonts.css"
75. System UI (face), what: "The reset's fallback when `tokens.color.css` is not linked, so `--font-body` is not declared."
76. System UI, use: "Nothing to set: it is what a page without the colour tokens renders in."
77. System UI, source: "the device"


### Colour

**color**

78. color, layer primitive: name "Scales"; what "The 31 scales of `tokens/color/source/radix-hct.dtcg.json`: steps 1 to 12 and a1 to a12 in each mode, and 050 to 950, in the optional `tokens/tokens.palettes.css`. No token of this manifest; a page reads one only to remap an alias."
79. color, layer semantic: name "Aliases and roles"; what "The two aliases `--neutral-1` to `-12` and `--accent-1` to `-12`, which a page remaps, and the eleven roles and the focus ring, which point at their steps and which components read; the two face stacks also live here (`color.css`)."
80. color, layer implementation: name "Component properties"; what "Each component's own colour properties (D25), whose defaults read a role: a button's background property defaults to `var(--color-bench, white)`. Described here only; each is in its component's manifest."
81. --neutral-1 … --neutral-12 (12), what: "The neutral scale's twelve steps, each `light-dark(light, dark)`: slate in light and sand in dark."
82. --neutral-1 … --neutral-12 (12), use: "Remap one on `:root`, in a rule after `tokens.color.css`, to change the page's neutral in both modes; the roles that point at it follow. A page's own stylesheet may read a step; a component never does."
83. --neutral-1 … --neutral-12 (12), avoid: "in a component stylesheet", instead --color-line (why: "components read roles only, so a page's remap reaches them")
84. --accent-1 … --accent-12 (12), what: "The accent scale's twelve steps, each `light-dark(light, dark)`: sky in light and blue in dark. A page has one accent."
85. --accent-1 … --accent-12 (12), use: "Remap one on `:root`, after `tokens.color.css`, to change the accent in both modes (`--accent-9: var(--violet-9)` with `tokens.palettes.css`); the accent, tint and focus ring follow. A component never reads a step."
86. --accent-1 … --accent-12 (12), avoid: "in a component stylesheet", instead --color-accent (why: "components read roles only")
87. --color-paper, what: "The page's ground, and the face of what sits flush on it: neutral 2 in light, neutral 1 in dark."
88. --color-paper, use: "The ground of a page (`reset.css`) and of the App Shell, and the face of a text control, a list, a menu, a popover and a tooltip."
89. --color-paper, avoid: "a raised surface (a card, a dialog) or a button's face", instead --color-bench
90. --color-bench, what: "The ground of a raised surface and a button's face: neutral 1 in light, neutral 2 in dark, the lighter of the two in both modes."
91. --color-bench, use: "A card, a dialog, a drawer, an alert, a button's face and a kbd."
92. --color-bench, avoid: "the page's own ground", instead --color-paper
93. --color-ink, what: "Text and icons: neutral 12."
94. --color-ink, use: "Every text that must be read, on paper, bench or tint; it meets the threshold for body text (Lc 75) on paper and bench."
95. --color-ink, avoid: "secondary text (help, a subtitle, a kicker)", instead --color-muted
96. --color-muted, what: "Secondary text: neutral 11."
97. --color-muted, use: "Help text, a subtitle, a kicker, a table's secondary column. It meets the threshold for other text (Lc 60), not for body text (Lc 75)."
98. --color-muted, avoid: "running text or a paragraph", instead --color-ink (why: "muted is under Lc 75")
99. --color-line, what: "A line that separates rows and parts: neutral 6."
100. --color-line, use: "A separator, a table's rules, a card's border, a tab list's rule, a menu's separator."
101. --color-line, avoid: "the border of a control or a popup", instead --color-edge
102. --color-edge, what: "A control's border: neutral 7."
103. --color-edge, use: "The border of a button, an input, a select, a popup and a dialog."
104. --color-edge, avoid: "a line between rows or parts", instead --color-line
105. --color-accent, what: "The one accent: accent 9."
106. --color-accent, use: "A solid: a primary button, a checked mark, a switch's checked track, a slider's fill and handle, a progress bar, a calendar's chosen day, a carousel's selected dot."
107. --color-accent, avoid: "a selected or pressed ground under ink", instead --color-tint
108. --color-accent, avoid: "text", instead --color-ink (why: "the accent is measured as a border, not as text")
109. --color-on-accent, what: "Text and marks on the accent: white in both modes; it does not follow a remap of the accent."
110. --color-on-accent, use: "A primary button's label, a check box's tick, a radio's dot, a calendar's chosen day. The switch's knob is a literal white of its own (D35), not this role."
111. --color-on-accent, avoid: "text on paper or bench", instead --color-ink
112. --color-tint, what: "A selected, pressed or active ground: accent 5."
113. --color-tint, use: "The ground of a selected option, tab or tree item, a pressed button and the active row of a list; ink sits on it."
114. --color-tint, avoid: "a solid fill", instead --color-accent
115. --color-bad, what: "An error: red 11 of each mode, a literal that does not follow a remap."
116. --color-bad, use: "An error's text, an invalid control's border, an alert or toast of `data-tone="bad"`."
117. --color-track, what: "The rail a control runs on: neutral 4."
118. --color-track, use: "A switch's and a slider's track, a progress bar's rail, an avatar's and a skeleton's ground."
119. --color-track, avoid: "a border", instead --color-edge
120. --focus-ring, what: "The focus outline: `2px solid` accent 8, a whole `outline` value."
121. --focus-ring, use: "`outline: var(--focus-ring)` on `:focus-visible`, read through a component's own `--<id>-focus-ring`."
122. --font-body, what: "The body stack: Inter, then Segoe UI and system-ui."
123. --font-body, use: "`reset.css` sets it on the root, so every role renders in it without `fonts.css`. The type group's `faces` say where each face comes from."
124. --font-display, what: "The display stack: the body stack until `tokens/fonts.css` makes it Inter Tight."
125. --font-display, use: "Only `fonts.css` reads it, for Display, Heading and Sub-heading."
126. --font-display, avoid: "in a component or a page", instead --font-body (why: "only fonts.css reads it (`check`)")


### Geometry

**control**

127. control, layer primitive: name "Constants"; what "The slopes, offsets and factors of the control: inputs. `--border` is a constant that components read, so it is in the semantic layer."
128. control, layer semantic: name "Derived lengths"; what "The control's lengths, each a line in F, re-declared on every scope: slot, margin, inset, gutter, row gap, control height, icon sizes, text edge."
129. control, layer implementation: name "Component properties"; what "A component's own properties (D25), whose defaults read a token here. Described here only; each is in its component's manifest."
130. --control-height, what: "H, the height of a control: S + 2M, 4F − 26."
131. --control-height, use: "The block size of a button, an input, a select and every control one row tall, and the unit of a page margin and a dialog's padding."
132. --slot, what: "S, the content box of a control: 2F − 8. An icon box is S square."
133. --slot, use: "The box of a control's icon or mark, and of a control nested in another's slot."
134. --margin, what: "M, a control's outer edge to its slot: F − 9, never under the border."
135. --margin, use: "A control's padding is the margin less the border (`--inset`); the gap from a label to its control is one margin."
136. --gutter, what: "G, the gap between parts inside a control: F − 9."
137. --gutter, use: "Between an icon and the text beside it, inside one control."
138. --border, what: "B, the border: 1px at every size, a fixed input."
139. --border, use: "Every border width; a padding is a distance less this (`calc(var(--surface-padding) - var(--border))`)."
140. --row-gap, what: "The gap between controls that sit side by side: 2M, at least 4px."
141. --row-gap, use: "Between controls side by side: a stack's items in a row, a toggle group's buttons, a card's or a dialog's actions."

**radius**

142. radius, layer primitive: name "Constants"; what "The radius slope and offset, and the corner step: inputs."
143. radius, layer semantic: name "Derived lengths"; what "The four corner levels, each a line in F: nested, control, surface, dialog."
144. radius, layer implementation: name "Component properties"; what "A component's own properties (D25), whose defaults read a token here. Described here only; each is in its component's manifest."
145. --control-radius, what: "The corner of a control: F − 6, capped at a pill."
146. --control-radius, use: "A button's, an input's and a select's corner."
147. --nested-radius, what: "The corner one level in: the control radius less M, 3px at every size."
148. --nested-radius, use: "A part inside a control and an item inside a popup: an option, a menu item, a badge, a kbd, a small button, and the row of a check box, a radio or a switch (its mark reads `--mark-radius`)."
149. --surface-radius, what: "The corner one level out: the control radius plus M."
150. --surface-radius, use: "A card, a popover, a hover card, an alert, a toast."
151. --dialog-radius, what: "The corner two levels out: the control radius plus 2M."
152. --dialog-radius, use: "A dialog, and a card shown as one."

**small**

153. small, layer primitive: name "Constants"; what "The mark corner share and the range's rule N: inputs."
154. small, layer semantic: name "Derived lengths"; what "The marks of a check box, a radio and a switch, the range's handle and track, at sm, md and the default, and the nested control height."
155. small, layer implementation: name "Component properties"; what "A component's own properties (D25), whose defaults read a token here. Described here only; each is in its component's manifest."

**levels**

156. levels, layer primitive: name "Constants"; what "The factor of each container level: inputs."
157. levels, layer semantic: name "Derived lengths"; what "The padding and gaps of field, group, surface, dialog, region and page, scaled by the tier where it applies."
158. levels, layer implementation: name "Component properties"; what "A component's own properties (D25), whose defaults read a token here. Described here only; each is in its component's manifest."
159. --page-margin, what: "The margin of a content area and the gap between surfaces in it: tier × H."
160. --page-margin, use: "Around a page's content and between its sections; it grows with the tier. The popups (popover, menu, tooltip, hover card) read it too."

**tiers**

161. tiers, layer primitive: name "Constants"; what "The tier multipliers and text steps: inputs (D27 names the multipliers as inputs)."
162. tiers, layer semantic: name "Derived lengths"; what "The tier in force, `--tier` (a constant that the tier classes and `ui-tier` redefine), and `--tier-inner`, its half strength inside a surface; other tokens read both."
163. tiers, layer implementation: name "Component properties"; what "A component's own properties (D25), whose defaults read a token here. Described here only; each is in its component's manifest."

**shell**

164. shell, layer primitive: name "Constants"; what "The sidebar slope and offset and the measure factor: inputs."
165. shell, layer semantic: name "Derived lengths"; what "The App Shell's lengths, each a line in F (D33)."
166. shell, layer implementation: name "Component properties"; what "A component's own properties (D25), whose defaults read a token here. Described here only; each is in its component's manifest."

**grid**

167. grid, layer primitive: name "Constants"; what "The column count and the gutter factor: inputs."
168. grid, layer semantic: name "Derived lengths"; what "The gutter between two columns, a line in F. A column's width is a share of the page's width and is no token."
169. grid, layer implementation: name "Component properties"; what "A recipe's own properties, whose defaults read a token here. Described here only; each is in its recipe's manifest."


### Motion

**motion**

170. motion, layer semantic: name "Motion"; what "The length and the easing of a state change: literals that components read."
171. motion, layer implementation: name "Component properties"; what "A component's own `--<id>-duration` and `--<id>-easing` (D25), whose defaults read these."
172. --motion-duration, what: "The length of a state change: 0.12s, an input."
173. --motion-duration, use: "A transition of a state: the switch and the disclosure read it. Reduced motion stays with each component."
174. --motion-easing, what: "The easing of a state change: `ease`."
175. --motion-easing, use: "Beside `--motion-duration` in a transition."

## Found (recorded, not changed)

- **Faces live in the colour group.** `--font-body` and `--font-display` are declared in `tokens/color/color.css` and its manifest. They belong to the typography system, and `--font-mono` is declared in no token file. The type group's `faces` point at them.
- **The kicker's colour lives in a type class.** `.t-kicker` and `.t-subtitle` set `color: var(--color-muted, dimgray)` in `tokens/type/type-roles.css`.
- **A second modifier.** `.t-subtitle` exists, and the user never named it. It is in the manifest because every `.t-*` class must be a role or a modifier.
- **Display is used by the jig and the site.** `t-display` is in `kit/blocks/jig/jig.js` and `jig/jig.src.html`, and `site/pages.mjs` (`head`, line 160) sets `<h1 class="ty t-display">` on every page's name; the demo has none (its `h1` is `t-heading`, `demo/index.html:95`).
- **The site names its pages with Display now** (`site/pages.mjs:160`); the demo's page name is still Heading, with no Display above it. The user's rule is Display for the name of a page.
- **The site puts the kicker alone on a heading.** `site/pages.mjs:155` (`part`) gives a part's label `h2.ty.t-label.t-kicker`, which conflicts with "never a heading by itself", and the kicker's `elements` (span, p) lack h2.
- **The jig keeps its own copy of the role classes.** `jig/jig.src.html` lines 23 to 37 define `.host .t-*` with its own colours (`var(--muted)`), so a change to `type-roles.css` does not reach it.
- **Inter is named and not loaded.** The body stack names Inter first, but only `fonts.css` imports it. Without `fonts.css`, text is Inter only where the device has it installed.
- **The first tier's name.** It is "Product" in every file: `tier="product"`, `.tier-product`, the tiers manifest, `docs/model.md:74`. It is also written "tier 1" (`docs/model.md:116`) and described as "application screens" (`kit/blocks/jig/jig.js:305`), "An app screen" (`kit/components/tier/tier.manifest.ts:17`) and "a product screen" (`kit/blocks/jig/jig.js:218`).
  - I searched every line that names the Content and Brand tiers, plus `docs/decisions.md` D9 to D11 and `docs/loops`. No second proper name was found, and none is picked.
- **No manifest token is a scale step.** The kind `scale-step` names only the palettes file's names.
- **`constants`/`derived` is not primitive/semantic.** Colour roles, `--border`, `--tier` and the motion tokens are semantic constants; the type helpers `--f-*` and `--s-*` are primitive derived tokens.
- **A page reads an alias.** `demo/index.html:76` reads `var(--accent-11)` for its links. That is allowed for a page; it is unmeasured (STATE says so).
- **Colour pairs that are drawn and not measured, now visible in `on`.** Ink on track (avatar, badge) and muted on tint (page recipes).
- **No kit stylesheet reads or sets an alias or a scale step.** Components, recipes, blocks and shells all pass; the line covers all four since `schema-fix` (`docs/loops/schema-fix/result.md`). Pages (demo/, site/) may read one.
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
  - 6,430 passes at the lane's own run (the gate on the merged tree had 6,522 passes: that is the figure for the tree).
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
- **Count lines.** The type check requires exactly six roles and Display alone multiplied. The colour check holds the roles to the names `color.css` declares, both ways, and counts none (a role added in both passes).
