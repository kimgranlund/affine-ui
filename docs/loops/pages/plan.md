# Pages: the plan

The planner's plan of 2026-11-23 for the pages goal, as returned. Since it was written: the token group it calls `frame` is `tokens/shell/` (`--shell-sidebar-width`, `--shell-rail-width`, `--shell-header-height`, `--shell-measure`, `--shell-dock-width`), already built; Q2 and Q14 are already closed.

GOAL      Affine's own pages, generated from the registries and manifests as ruled sheets, with a row preview, a modal index and one draggable trigger, built as lanes that share no file.

QUESTIONS none. The coordinator's message of today closes Q2 (the five lengths become tokens) and Q14 (the modal index is built, and nothing takes a shadow). Both are planned below as decided.

DESIGN
1. **Folder and output.** `site/` holds the source, with its own `site/CLAUDE.md`. The build writes one file, `site/dist/site.html`, with hash routes: `#/`, `#/components`, `#/components/<id>`, `#/recipes/<id>`, `#/blocks/<id>`, `#/shells/<id>`, `#/tokens/<id>`. The reasons for one file:
   - Links between separate artifacts cannot be kept stable.
   - Home's previews already need every define file.
   - One registry row and one republish per version, against about 25.
   - Theme, size and the trigger's place carry across pages.
   
   Each page is a `<template data-route>`, cloned into `main` on navigation, so only one page's components are connected at a time. `demo/` is not replaced: it stays the flat component page that `check` leans on, and `demo/shell.html` stays the shell's page.
2. **Generated, so a page cannot drift.** `site/pages.mjs` exports a pure `sitePagesFrom({ catalog, components, recipes, blocks, shells, tokens, version })`, built the way `catalogFrom` is. It returns every route with its tables as data (`{ id, columns, rows }`) and its HTML. It reads `kit/catalog.json` for what the catalog holds. It reads the manifests through the `lib.mjs` registries for what the catalog leaves out on purpose: `properties`, and every recipe, block, shell and token group. `catalog.json` is not widened. `lib.mjs` `siteHtml()` builds an esbuild entry in memory from every define file in the registries plus `site/site.js`, inlines every stylesheet in catalog load order, and refuses `</script` or `</style`. A new component (parity included) gets its page with nothing hand-written.
3. **The pages.**
   - **Home:** an index table of everything. Columns: name and summary, kind (tag), status (mark), and three right-aligned mono figures for settings, parts and properties. It is sorted by name, with `aria-sort`. Then one story, generated from the control token group: the group summary as the lede, `H = 4F − 26` as the pulled-out formula, a figure of `ui-button` at 10, 14 and 22, and the `--control-height` formula as the code sample.
   - **Component page:** a head (kinds, tag, summary), then a "Use" part (`use` and `avoid`), then specimens of `example` at 10, 14 and 22, then the other examples. Its tables: Settings, Parts, Events, States, Accessibility, Properties, Rules.
   - **Recipe, block and shell pages:** the same shape over their own fields. Blocks show their example as code, not live, because `block-jig` allows one per page and the trigger is fixed.
   - **Token group page:** Constants, then Derived with mono figures at 10, 14 and 22 computed from `line`, then Rules.
   - **Grid:** the 18 components (`#/components`).
4. **The five lengths are a token group, `frame`** (D32, the user's), at the Product tier:

   | Token | Line | 10 / 14 / 22 px | Fallback at F = 16 |
   |---|---|---|---|
   | `--sidebar-width` | 16F + 16 | 176 / 240 / 368 | `17em` |
   | `--rail-width` | 8F − 42 | 38 / 70 / 134 | `5.375em` |
   | `--header-height` | 6F − 34 | 26 / 50 / 98 | `3.875em` |
   | `--measure` | 44F | 440 / 616 / 968 | `44em` |
   | `--dock-breakpoint` | 68F − 36 | 644 / 916 / 1460 | `65.75em` |

   The breakpoint is written as `sidebar + measure + 2·page-margin`. So 68F − 36 holds at the Product tier only: in a tier the page margin is multiplied and the breakpoint follows.
5. **The jig and the new group.** The group lands in `tokens.geometry.css`, so the jig's `.host` and panel scopes resolve it with no jig edit. It gets no dial and no read-out: these are confirmed values, not ones to tune.
6. **Docking needs no query on the breakpoint and no script.** A media or container query cannot read a custom property, and a shell class may not hold `var(--`.
   - The shell's grid column is `clamp(rail, rail + (100% − breakpoint) · 999, dock)`, so the sidebar is the rail at or below the breakpoint and the docked width above it. Every term is a private property over a token.
   - Inside the sidebar, which is an inline-size container, `@container (width < 8em)` hides `[data-rail="hide"]` visually, without removing it from the accessible name. 8F lies between the rail (8F − 42) and the sidebar (16F + 16) at every F.
   - Undocked means the rail: full height, no expand toggle, no off-canvas.
7. **The sheet folds by the same trick.** A part is a wrapping flex row. The label's basis is `clamp(label, (fold − 100%) · 999, 100%)`, with fold = label column + gutter + measure (64F − 130: 510 / 766 / 1278). Below the fold the label sits above its body. The body is at most one measure and scrolls sideways inside itself, so a wide table never makes the page scroll.
8. **Five recipes now, all CSS, no new token:** `sheet` (`article.sheet`), `index` (`table.index`, D29), `tag` / `status` / `count` (`span.*`), `grid` (`ul.grid`), `story` (`section.story`: lede, figure, formula, code) and `specimens` (`div.specimens`; each caption sits outside its `.scope`, and each specimen scrolls sideways inside itself). The contract tables are the `index` recipe filled by the generator; they have no recipe of their own.
9. **Two blocks.**
   - `block-trigger`, with its private `block-trigger-handle`. It owns drag, snap, the stored place and the panel.
   - `block-index`. It owns row focus, search, Enter to go and the row preview, styled by a `preview` recipe (`div.preview`).
   
   The modal index is `block-index` inside the existing `dialog.dialog`.
10. **Drag rules, with no number.** A drag starts when the pointer leaves the handle's box; a release inside it is a click. A release snaps to the viewport's 3×3 thirds, and the centre cell goes to the nearest edge centre. Holding Space and pressing an arrow moves one cell in the 3×3, skipping the centre. Escape while Space is held puts the place back. Releasing Space after a move does not activate. When the handle covers the focused element it moves to the nearest free place, is not stored, and returns when focus leaves. `localStorage` is wrapped in `try`, as `jig.js` does it.
11. **No shadow** (D33). The trigger, panel, preview and modal are separated by a 1px `--color-edge`, a gap and the `--color-bench` ground. Each lane's test asserts a computed `box-shadow: none`.
12. **The jig is not embedded in the panel.** "Tune" opens a `dialog.dialog` holding `jig/dist/jig.html` in an `<iframe srcdoc>`. The jig finds its parts by document id, writes `location.hash` (which collides with the site's router), a body class, `window.jig` and `localStorage`, and its panel CSS has literals that the block rules refuse. In an iframe none of this collides and the jig is not edited.
13. **What waits for the parity goal.**
    - Needs parity's popup base and dismissal: the row preview (L8) and the trigger's panel (L9).
    - Needs parity's roving focus: arrow keys over index rows, on Home and in the modal (L8).
    - Until then, rows are reached by Tab only.
    - Needs none of tooltip, toast or menu.
14. **Check:** a new `scripts/site-check.mjs` with its own bounded browser part, and `--only site`. `check.mjs` only gets hooks: `site` joins its page-folder lists (lines 95, 473, 534–536, 677, the layer page set) and its generated-current list.
15. **The lineage.** The look comes from the user's word "build" on `docs/page-structure.md`. It does not answer Q10, which stays open.

STEPS

**L0 drive keys.** Small enough for the orchestrator to do inline.
- **Folder:** `scripts/`
- **Files:** `scripts/check.mjs` (drive gains the steps `{keydown: key}` and `{keyup: key}`, and every held key is let up before each test, as `{release}` does for the mouse), `kit/test/drive.test.js`.
- **Contract:** none.
- **Proof:** a drive test that holds Shift with `keydown` and types `a`, which must read `A`; after `keyup` it must read `a`. It is red first ("unknown step"). Run with `--only drive`.
- **Sees:** nothing.
- **Risk:** medium (a harness).
- **Depends on:** `loop/check-upkeep` merging first, because it has uncommitted edits to `check.mjs`, `lib.mjs`, `docs/registry.ts` and `kit/test/cases.js`.

**L1 frame tokens.**
- **Folder:** `tokens/`
- **Files:** `tokens/frame/frame.css`, `tokens/frame/frame.manifest.ts`, `tokens/registry.ts` (after `tiers`, before `color`), `tokens/CLAUDE.md` (the groups line), `docs/model.md` (a "Frame" section and five fallback rows), `kit/test/tokens.test.js`.
- **Contract:**
  - id `frame`, title "Page frame", files `["frame.css"]`.
  - Constants:
    - `--sidebar-slope` "16" (×F, Q2, the user 2026-11-22)
    - `--sidebar-offset` "16px"
    - `--measure-factor` "44" (×F)
  - Derived:
    - `--sidebar-width` `calc(var(--sidebar-slope) * var(--F) + var(--sidebar-offset))`, line "16F + 16"
    - `--rail-width` `calc(var(--control-height) + 2 * var(--slot))`, line "8F - 42"
    - `--header-height` `calc(var(--control-height) + var(--slot))`, line "6F - 34"
    - `--measure` `calc(var(--measure-factor) * var(--F))`, line "44F"
    - `--dock-breakpoint` `calc(var(--sidebar-width) + var(--measure) + 2 * var(--page-margin))`, line "68F - 36", note "Product tier; follows the tier's page margin"
  - Rules:
    - "The rail is narrower than the sidebar at every size (8F − 42 < 16F + 16)"
    - "The header is one control and one slot (H + S)"
    - "The breakpoint is the sidebar, the measure and two page margins"
- **Proof:**
  - `check` token lines: the manifest equals the stylesheet, `tokens.geometry.css` is current, and each file loads alone.
  - `tokens.test.js`: each of the five equals the px values in the table above at 10, 14 and 22 in a `.scope`.
  - In `ui-tier tier="content"` at 14, the breakpoint equals sidebar + measure + 2·page-margin read from probes, and does not equal 68F − 36.
- **Sees:** nothing on a page yet.
- **Risk:** medium (others lean on it): one review.
- **Depends on:** none.

**L2 site gate.**
- **Folder:** `site/` and `scripts/`
- **Files:** `site/CLAUDE.md`, `site/index.html` (marks `<!--STYLES-->`, `<!--PAGES-->`, `/*ENTRY*/`, `__VERSION__`; body is `<shell-app><header>…</header><main id="page"></main></shell-app>`), `site/site.js` (the router: clone the template, set the title, focus the h1, fall back to Home), `site/site.css`, `site/pages.mjs`, `scripts/lib.mjs` (`siteHtml`, `sitePages`), `scripts/build.mjs`, `scripts/site-check.mjs`, `scripts/check.mjs` (hooks only). Generated: `site/dist/site.html`.
- **Contract:** none is a manifest. These are fixed for the recipe lanes:
  - **Routes:** as DESIGN 1.
  - **Table columns:**

    | Table | Columns |
    |---|---|
    | Settings | Attribute, Type, Default, Role, Note (with value notes) |
    | Parts | Part, By, Accepts, Count, Order, What |
    | Events | Name, When, Detail |
    | States | Name, Means, Reach |
    | Accessibility | Role, Name, Keys |
    | Properties | Name, Default, Note |
    | Rules | Id, Text |
    | Exports | Name, Signature, What |
    | Regions | Part, Required, What |
    | Uses | Components, Recipes |
    | Constants | Name, Default, Note |
    | Derived | Name, Formula, Line, 10, 14, 22 |

  - **Markup:**
    - `article.sheet > header[data-part=head]` holds `p.t-kicker`, `h1` and `p[data-part=summary]`.
    - Each `section[data-part=part][aria-labelledby]` holds `h2[data-part=label].t-kicker` and `div[data-part=body]`.
    - In tables, figure cells are `td[data-part=figure]`.
    - Each specimen is `figure[data-part=specimen]` holding `figcaption` ("14px"), then `div.scope` with an inline font size and the example inside.
  - **Ids:** every `id`, and every `for`, `aria-labelledby`, `aria-describedby`, `aria-controls`, `list` and `form` that names one, gets a suffix per specimen.
  - **CSS:** links come from the registries, so a recipe's CSS is picked up when it is registered.
- **Proof** (each line made to fail once, and the break named in the report):
  - Static lines:
    - `site/dist/site.html is current`
    - `site: every registry entry has a page`
    - `site: each page's tables equal their manifests`
    - `site: every specimen passes validate and no id repeats`
    - `site: the page rules catch each fault in their fixtures` (a missing route, a dropped row, a swapped cell, a stale cell, a duplicate id, an invalid example)
  - Per engine:
    - `site loads every page clean, every tag defined` (no request but icons and fonts, both answered)
    - `site tables render as their model`
    - `no site page scrolls sideways at 380px at 14 and 22px text`
    - `the heavy fixture site does not scroll sideways at 380px`. This one is built in memory from fixture manifests: 48 components, 40 settings rows, a 60-word summary, 26 properties and a very long default.
- **Sees:** every page, live, unstyled until the recipes land.
- **Risk:** medium: one review of the range.
- **Depends on:** L0 and check-upkeep.

**L3 sheet recipe, the reviewed pilot of the fan-out.**
- **Folder:** `kit/recipes/`
- **Files:** `kit/recipes/sheet/sheet.css`, `kit/recipes/sheet/sheet.manifest.ts`, `kit/recipes/registry.ts`, `kit/test/recipe-sheet.test.js`, `kit/test/suite.js`.
- **Contract:** element `article`, selector `article.sheet`, no script. Children are `head` and `part` (many). Properties:
  - `--recipe-sheet-label-column` `calc(4 * var(--control-height, 2.375em))`
  - `--recipe-sheet-gutter` `var(--page-margin, 2.375em)`
  - `--recipe-sheet-measure` `var(--measure, 44em)`
  - `--recipe-sheet-fold` = the label, gutter and measure private names summed
  - `--recipe-sheet-part-padding` `var(--surface-padding, 1.5em)`
  - `--recipe-sheet-rule-width` `var(--border, 1px)`
  - `--recipe-sheet-rule-color` `var(--color-line, gainsboro)`
  - `--recipe-sheet-summary-fg` `var(--color-muted, dimgray)`
- **Proof:** the layer lines and the headless line. The test, at 10, 14 and 22:
  - the label is 4H wide and the gutter is H
  - the body is at most 44F
  - at fold + 1px the label sits beside the body; at the fold and at fold − 1px it sits above. The beside case is asserted first.
  - one 1px rule between parts and none above the first
  - at 380px and 22px text, a wide table inside scrolls its body and the sheet does not overflow.
- **Sees:** pages ruled into a label column.
- **Risk:** high, as the pilot: one review.
- **Depends on:** L1.

**L4 recipe fan-out**, five builders on disjoint folders. The lane owner writes `kit/recipes/registry.ts` and `suite.js`.
- **Folder:** `kit/recipes/`
- **Files:** `index/`, `tag/`, `status/`, `count/`, `grid/`, `story/` and `specimens/` (each a `.css` and a `.manifest.ts`), with `kit/test/recipe-<id>.test.js` for each.
- **Contract:**
  - **`table.index`:** parts `caption`, `head`, `body`. Properties:
    - cell padding: block `--margin`, inline `--text-edge`, with the first and last cell flush
    - row height `--control-height`
    - rule `--border` / `--color-line`, head rule `--color-edge`, head text `--color-muted` at `--text-label`
    - figures in `var(--font-mono, ui-monospace, monospace)` with tabular numerals
    - the sort mark, an arrow glyph after the header text, in `--color-accent`
    - row hover `--color-tint`
    - cells wrap anywhere
  - **`span.tag`:**
    - height `--nested-height`, inline padding `--margin`, radius `--nested-radius`
    - a 1px `--color-edge` border, mono text at `--text-label`
  - **`span.status[data-status=stable|experimental]`:** a "●" glyph and a word: muted when stable, accent when experimental. No length.
  - **`span.count`:**
    - mono tabular figure, minimum width and height `--nested-height`, radius half of it
    - a 1px edge, muted text
  - **`ul.grid`:**
    - cells of at least `--sidebar-width`, auto-fill
    - the 1px rules are the gap over the line colour, with an outer border
    - cells on paper, padding `--surface-padding`, gap `--field-gap`
  - **`section.story`:**
    - parts `lede` (`--text-title` at the measure), `figure` (a muted caption at `--text-label`), `formula` (mono `--text-heading` with a 1px accent rule at the inline start, padded by `--surface-padding`) and `code` (bench, a 1px edge, `--surface-radius`, padding `--surface-padding`, scrolls sideways)
    - gap `--surface-padding`
  - **`div.specimens`:**
    - parts `specimen` (many), wrapping, gap `--page-margin`
    - a 1px line between specimens; the caption is mono, muted and outside the scope
    - each specimen scrolls sideways inside itself
- **Proof:** for each recipe, its layer lines and headless line. Each test measures its lengths at 10, 14 and 22 against the tokens it reads, and reads the rule and colour computed values. The site's 380px lines stay green on the merged tree.
- **Sees:** the site looks like the exploration.
- **Risk:** low: no review after the reviewed pilot; the gate proves it.
- **Depends on:** L3's review.

**L5 App Shell lengths.**
- **Folder:** `kit/shells/`
- **Files:** `kit/shells/app/app.css`, `kit/shells/app/app.manifest.ts`, `kit/shells/app/components/sidebar/sidebar.css`, `kit/shells/app/components/sidebar/sidebar.manifest.ts`, `kit/shells/CLAUDE.md`, `kit/test/shell-app.test.js`, `demo/shell.html`.
- **Contract:**
  - **Regions:** `sidebar` (optional, first), `header` (optional author `<header>`, before main), `main` (required). It is a grid; without a sidebar it has one column.
  - **New properties:**
    - `--shell-app-dock-width` `var(--sidebar-width, 17em)`
    - `--shell-app-rail-width` `var(--rail-width, 5.375em)`
    - `--shell-app-breakpoint` `var(--dock-breakpoint, 65.75em)`
    - `--shell-app-header-height` `var(--header-height, 3.875em)` (a minimum height, content centred)
    - `--shell-app-header-padding-inline` `var(--page-margin, 2.375em)`
    - `--shell-app-header-gap` `var(--row-gap, 0.875em)`
    - `--shell-app-header-border-width` `var(--border, 1px)`
    - `--shell-app-header-border-color` `var(--color-line, gainsboro)`
  - **Sidebar:** loses `--shell-app-sidebar-width`, because the shell now sets its width. It becomes an inline-size container and states the `[data-rail="hide"]` rule from DESIGN 6.
  - **Notes:** the two Q2 notes are rewritten.
  - No class change.
- **Proof:** the test at 10, 14 and 22:
  - with the shell at breakpoint + 1px the sidebar is 16F + 16; at the breakpoint and 1px below it is 8F − 42. The docked case is asserted first.
  - the header is at least 6F − 34
  - `[data-rail=hide]` is shown when docked and hidden in the rail, with the name kept (Chromium's accessibility tree)
  - in a content tier the breakpoint follows the tier's page margin
  - at 380px and 22px text the page does not scroll sideways
  - The headless line runs, and `--only pages` loads `demo/shell.html`.
- **Sees:** `demo/shell.html` docks and becomes a rail as it narrows.
- **Risk:** high: one review.
- **Depends on:** L1.

**L6 trigger: drag, snap, remembered place.**
- **Folder:** `kit/blocks/`
- **Files:** in `kit/blocks/trigger/`: `trigger.js`, `trigger.define.js`, `trigger.css`, `trigger.manifest.ts`, `components/registry.ts`, and `components/handle/` with `handle.js`, `handle.define.js`, `handle.css`, `handle.manifest.ts`. Also `kit/blocks/registry.ts`, `kit/test/block-trigger.test.js`, `kit/test/trigger.html` (a page for an iframe), `kit/test/suite.js`.
- **Contract, `block-trigger`:**
  - Props:
    - `place`: enum top-left, top, top-right, right, bottom-right, bottom, bottom-left, left; default `bottom-right`; role state. The attribute is the starting place; a stored place wins at connect.
    - `storageKey` (attribute `storage-key`): string, default `affine-ui-trigger`; empty means nothing is stored.
  - Regions: `handle` (required, first), `panel` (optional, inert until L9).
  - private `["handle"]`; uses components `["icon"]`.
  - Event `placed`, detail `{ place, previous, source: pointer|keyboard|avoid }`.
  - States: the eight places and `dragging`.
  - It is a manual popover shown at connect, so it floats in the top layer and is inert under a modal, by the browser's rule.
  - Properties:
    - `--block-trigger-inset` `var(--region-padding, 1.5em)`
    - `--block-trigger-size` `var(--control-height, 2.375em)`
- **Contract, `block-trigger-handle`:**
  - Role button with a tab stop; its name comes from the author's `aria-label`.
  - Keys:
    - Enter, or a Space tap, activates.
    - Space held with an arrow moves.
    - Escape while held puts the place back.
  - Properties:
    - radius `var(--control-radius, 0.625em)`
    - border `var(--border, 1px)` in `var(--color-edge, lightgray)`
    - ground `var(--color-bench, white)`
    - text `var(--color-ink, black)`
    - focus ring `var(--focus-ring, 2px solid deepskyblue)`
    - `box-shadow` none
- **Proof** (`drive`, opposite state first):
  - The handle is H square and one inset from the edges at each of the 8 places, at 10, 14 and 22.
  - A pointer drag to each third snaps as expected; a move inside the box is a click.
  - Space held with arrows moves one cell and fires no click; a Space tap clicks once; Escape puts it back.
  - The place survives a reload of the iframe; a sandboxed iframe that throws on storage falls back to the attribute with no error.
  - It moves off a focused element it covers and returns when focus leaves, with the stored place unchanged.
  - `placed` carries the right detail; no shadow.
- **Sees:** a draggable square in `kit/test/trigger.html`.
- **Risk:** high: one review.
- **Depends on:** L0 for the keyboard test.

**L8 index block and preview** (waits for parity's popup base, roving focus and dismissal).
- **Folder:** `kit/blocks/`
- **Files:** in `kit/blocks/index/`: `index.js`, `index.define.js`, `index.css`, `index.manifest.ts`. In `kit/recipes/preview/`: `preview.css`, `preview.manifest.ts`. Also `kit/blocks/registry.ts`, `kit/recipes/registry.ts`, `kit/test/block-index.test.js`, `kit/test/recipe-preview.test.js`, `kit/test/suite.js`.
- **Contract, `block-index`:**
  - Prop: `delay`, number, 150 (ms; starting value).
  - Regions:
    - `search` (optional `ui-input type=search`, first): filters rows by their text; Down moves to the first visible row.
    - `table` (required `table.index`): each row's first cell holds its link, an optional `template[data-part=preview]` and an optional `ui-button[data-part=preview-button]` "Preview".
    - `preview` (optional `div.preview[popover]`).
  - Uses: components `input` and `button`; recipes `index` and `preview`.
  - States: `previewing`, `filtered`.
  - Behaviour:
    - Rows are one roving stop: Up, Down, Home, End. Enter follows the row's link.
    - Focusing a row opens its preview at once; a pointer opens it after the delay.
    - It stays open while the pointer is inside it and closes on leaving or Escape. Inside a modal the first Escape closes only the preview.
    - The template is cloned in on open and removed on close.
    - Tab reaches the preview's controls and never traps.
- **Contract, `preview` recipe:**
  - width `calc(9 * var(--control-height, 2.375em))`, capped at the viewport
  - bench ground, a 1px edge, `--surface-radius`, padding `--surface-padding`
  - placed beside the row, with `position-try-fallbacks` putting it under the row when it does not fit
  - no shadow
- **Proof:**
  - roving keys and Enter navigating, in an iframe
  - filter counts
  - the hover delay: not open at 100 ms, open by 200
  - focus opens it at once
  - the live specimen can be operated (a switch inside toggles)
  - Escape order inside `dialog.dialog`
  - it folds under the row in a narrow iframe
  - the Preview button with an emulated touch pointer
  - no shadow
- **Risk:** high: one review.

**L9 trigger panel** (waits for parity's popup base and dismissal, and for L6).
- **Folder:** `kit/blocks/`
- **Files:** `trigger.js`, `trigger.css`, `trigger.manifest.ts` and `kit/test/block-trigger.test.js`.
- **Contract:**
  - The `panel` region is required to be `div[popover]`. The handle opens and closes it through the popup base.
  - `position-area` follows the place, away from the nearest edge, using physical keywords only (the floor).
  - It is separated from the handle by one `--margin`.
  - Properties: `--block-trigger-panel-max-width` `calc(12 * var(--control-height, 2.375em))` (starting value), bench ground, a 1px edge, `--surface-radius`, padding `--surface-padding`, no shadow.
  - Escape or a light dismiss puts focus back on the handle; a drag closes the panel.
- **Proof:**
  - from each of the 8 places the panel lies inside the viewport, on the side away from the edge
  - its width is at most 12H at 10, 14 and 22
  - focus returns after Escape
  - after a modal opened from inside the panel closes, focus is on the handle
  - no shadow
- **Risk:** high: one review.

**L11 site wiring** (after L2, L4, L5, L8 and L9).
- **Folder:** `site/`
- **Files:** `site/index.html`, `site/site.js`, `site/site.css`, `site/pages.mjs`, `scripts/site-check.mjs`, `scripts/lib.mjs` (inlines `jig/dist/jig.html` as `srcdoc`).
- **Contract:**
  - The panel holds:
    - Theme: a `ui-select` with system, light and dark, writing `data-theme` on `html`.
    - Text size: a `ui-slider` from 10 to 22, writing the root font size.
    - Zoom: a `ui-slider` from 50 to 200%, applied as `zoom` on each `.specimens` only.
    - "Show everything": opens `dialog.dialog` with `block-index`, its search and the full index; then focuses the handle.
    - "Tune": opens a dialog with the jig's iframe.
  - The three controls are stored, with storage in `try`.
  - Home and the grid sit inside `block-index` with previews.
- **Proof** (per engine):
  - the keyboard drag moves the trigger and survives a reload
  - the panel opens toward the middle from the top-left and the bottom-right
  - the theme changes paper
  - at 22px text nothing scrolls sideways at 380px
  - the modal: "sel" filters, then Down and Enter goes to `#/components/select` and closes the dialog; Escape puts focus on the handle
  - a Home row's preview opens and can be operated
  - the iframe's `window.jig.changeSet()` has no changes
  - no shadow on the trigger, panel, preview or modal
- **Risk:** medium: one review.

PARALLEL
- **Now:** L1 and L6 together. They share no file and do not touch check-upkeep's files, but L6's keyboard test needs L0.
- **After check-upkeep merges:** L0, then L2.
- **After L1:** L3 and L5 together. Both add a line to `suite.js`; keep both at merge.
- **After L3's review:** L4.
- **After parity's core:** L8 and L9 together (disjoint files; only L8 writes the registries).
- **Last:** L11.

FOLDS (the orchestrator)
- **Before any lane** (docs only, committed as the user's decision):
  - Delete Q2 and Q14 from the register.
  - Write D32 (the frame lengths are tokens, with the breakpoint derived) and D33 (the modal index is built; no shadow) in `docs/decisions.md`.
  - Strike "a content-width sidebar" from Q11.
  - Rewrite the sentences that name Q2 or Q14 in `docs/page-structure.md`, `docs/lineage.md` ("the shells goal (Q2)") and STATE's App Shell entry. The records check fails on a deleted id that a registered document still names.
- **L0:** a drive line in `scripts/CLAUDE.md`, which is at 60/60, so merge two of its lines first.
- **L2:**
  - Add a `site/` row to the root `CLAUDE.md` table (56 lines, room for it).
  - In `scripts/CLAUDE.md`, add `site/dist/site.html` to the build row and a site-check line (one more line to free).
  - Write D34: the site, one file, hash routes, generated from manifests, demo stays.
- **Every merge:**
  - Resolve conflicts in generated files (`site/dist`, `jig/dist`, `demo/dist`, `tokens.*`, the catalog) by rebuilding, never by hand.
  - Keep every lane's line in `suite.js` `FILES`.
  - Update STATE's "Works" and "Known gaps".
- **L11:**
  - Publish `site/dist/site.html` and add its "generated" row with its hash to `docs/registry.ts`.
  - Bump the version to 0.32.0 and rebuild.
  - Add a demo "Recent builds" card (`demo/index.html`).
  - Delete `docs/page-structure.md` and its registry row.

PICKED, NOT CONFIRMED
- Folder `site/`; one file with hash routes; `demo/` unchanged; token groups get pages; blocks show their example as code, not live.
- Token group `frame` with its names, the slope and offset constants, and no jig dial or read-out.
- Sheet label column 4H (56 / 120 / 248). The gutter is the page margin H (14 / 30 / 62). The fold is label + gutter + measure.
- Grid cell minimum `--sidebar-width`.
- The rail-label threshold `8em` (80 / 112 / 176).
- Undocked is a rail with no toggle; the header is not sticky; the shell, not the sidebar, owns the sidebar's width.
- `data-rail="hide"` as the author's mark.
- Specimen sizes 10, 14, 22.
- Starting values from the spec, made into properties:

  | Value | Line | 10 / 14 / 22 |
  |---|---|---|
  | Preview width 9H | 36F − 234 | 126 / 270 / 558 |
  | Panel maximum width 12H | 48F − 312 | 168 / 360 / 744 |
  | Trigger H square | 4F − 26 | 14 / 30 / 62 |
  | Trigger inset S | 2F − 8 | 12 / 20 / 36 |

- The 150 ms delay.
- No click-to-sort; tables scroll inside their part.
- The story is generated from the control group.
- The drag rules (leaving the handle's box, thirds); physical place names with `bottom-right` as default; a stored place wins.
- The trigger is a top-layer manual popover; the `placed` event.
- The preview covers the rows below it rather than pushing them down.
- Zoom applies to specimens only; theme, size and zoom are stored.
- The jig runs in an iframe dialog.
- The site draws its own icons inline; specimens fetch theirs from jsDelivr.
- The site has no sidebar: its header holds the name, a breadcrumb and the version.

LINES FOR THE REGISTER
- Confirm or change the pages goal's picks (the list above).
- Should "Tune" let the jig tune the page under it? That would mean a redesign of `block-jig`: ids, hash, body class, its panel CSS in the block. Or does the iframe stay?
- Should the site's pages have the App Shell's sidebar for navigation, or stay index-only as built?
- Once the site is published, retire the published "Affine UI Components" page (from `demo/dist`) or keep it?
- Does the user's "build" on `docs/page-structure.md` also answer Q10 (the lineage), or does Q10 stay open?

RISKS
- **Engines.** Whether `@container` `em` resolves on the sidebar, and whether `position-try-fallbacks` and the physical `position-area` keywords work, at the floor in all three engines. L5's and L8's pilots prove them first.
- **Zoom.** The known gap with `ui-select` under CSS `zoom` hits specimen selects when zoomed, unless parity's anchor positioning replaces `place`.
- **Narrow layouts.** The known gap "the inline field layout does not fall back in a narrow container" is why each specimen scrolls inside itself.
- **Parity coupling.** Every new parity component gets a page and runs the site lines, so a bad example turns a parity gate red.
- **Published artifact.** Whether an `iframe srcdoc`, a fetch from jsDelivr and the inlined Google Fonts `@import` work there is not known. `localStorage` may throw, which is guarded.
- **Ids.** Rewriting ids could change what an example means. Validating after the rewrite guards it.
- **Wall time.** The site part's wall time inside the 180 s per-engine bound: give it its own bound.
- **WebKit drags.** The WebKit mouse lines fail while the screen is locked (Not verified), which hits L6's and L11's drag lines.

STARTS NOW: L1 and L6. After check-upkeep merges: L0, then L2. After L1: L3 and L5. After L3's review: L4. WAITS for parity's popup base, roving focus and dismissal: L8 and L9. Then L11. Nothing waits for the user.

Files read: `/Users/kimba/Projects/affine-ui/docs/page-structure.md`, `/Users/kimba/Projects/affine-ui/docs/STATE.md`, `/Users/kimba/Projects/affine-ui/docs/decisions.md`, `/Users/kimba/Projects/affine-ui/scripts/lib.mjs`, `/Users/kimba/Projects/affine-ui/kit/shells/app/app.manifest.ts`, `/Users/kimba/Projects/affine-ui/kit/blocks/jig/jig.js`.
