# layers: the plan

The planner's plan of 2026-11-22 for blocks, recipes and shells, as returned: four lanes, L1 alone, then L2, L3 and L4 at once. The user was not asked: every pick is under "PICKED, NOT CONFIRMED".

**Plan: blocks, recipes and shells (planner, read-only, nothing written)**

```
GOAL      Build the layers above components: recipes, blocks and shells. Each gets a CLAUDE.md, a registry, a manifest type and check rules, and they are proved by the dialog recipe, the App Shell (with a private sidebar) and the jig as a block. jig/dist/jig.html stays where it is.

QUESTIONS none

DESIGN
1. Recipe. Lives in kit/recipes/<id>/ as <id>.css and <id>.manifest.ts, typed by a new RecipeManifest in kit/manifest.ts. Fields: id, summary, element, selector, css, script, exports, children, tokens, colors, properties, a11y, example, notes. No element of its own. Listed in kit/recipes/registry.ts. Its CSS is in @layer kit and every selector starts at `selector`. The token block sits on `selector`, with names --recipe-<id>-* and --_recipe-<id>-*.
2. Block. Lives in kit/blocks/<id>/ as <id>.js, <id>.define.js, <id>.css and <id>.manifest.ts. Tag block-<id>, listed in kit/blocks/registry.ts. Its manifest (a new LayerManifest) has the component fields plus:
   - regions: {part, required, what}[], the data-part children a page fills;
   - uses: {components, recipes};
   - private: the ids of its own components in <id>/components/, which have their own registry.ts.
   The define file imports the define file of every component in `uses` and in `private`, then registers its own tag.
3. Shell. Same shape as a block, in kit/shells/<id>/, tag shell-<id>, listed in kit/shells/registry.ts.
   - A private component is tagged <block|shell>-<owner>-<id> (shell-app-sidebar).
   - Its property names use the tag as stem: --shell-app-sidebar-*.
   - Level gains 'region' (docs/model.md, level 4).
4. Dialog recipe markup:
   <dialog class="dialog" aria-labelledby="h"><h2 data-part="heading" id="h">…</h2><p data-part="description">…</p>…body…<form method="dialog" data-part="actions"><ui-button type="submit" value="cancel">…</ui-button><ui-button type="submit" variant="primary" value="ok">…</ui-button></form></dialog>
   Its values are ui-card[level="dialog"]'s, from existing tokens only:
   - padding --dialog-padding minus --border; radius --dialog-radius; gap --surface-padding;
   - heading --text-title / --line-title / 600; description muted; actions gap --row-gap;
   - border --color-edge; background bench; text ink;
   - max size 100% minus 2 × --page-margin; the browser's own backdrop.
   It needs no anchor positioning, so it does not raise the engine floor further.
5. `await openDialog(el, { modal = true } = {})`, in a new file kit/core/dialog.js (the recipe's `script`):
   - It rejects with TypeError if el is not an HTMLDialogElement.
   - If el is closed, it sets returnValue to '' and calls showModal() (or show()).
   - It resolves to el.returnValue at the next `close`: the submitter's value, or '' on Escape.
   - If el is already open it opens nothing and resolves at the next close.
   - After close, if focus is in the dialog or on body, focus goes back to the element that had it when the helper was called.
   - No close on a backdrop click, no `closedby`.
6. App Shell, <shell-app> in kit/shells/app/.
   - Regions: sidebar (optional, first: a <shell-app-sidebar>) and main (required: the author's <main>).
   - The two touch with no gap (docs/model.md "flush"). Main is padded --page-margin with --page-margin between its children (page level, H). The shell has a min height of 100dvh and a paper background.
   - Private <shell-app-sidebar> (kit/shells/app/components/sidebar/) has author parts head, body (fills and scrolls) and foot. It is padded --region-padding (its end side minus --border), with --region-padding between parts (region level, S).
   - The sidebar is bench-coloured with a --border line in --color-line on its end edge, and sticky with a max height of 100dvh.
   - Its width comes from its content: --shell-app-sidebar-width defaults to `auto`, so no length is chosen.
   - Neither element has a role. The landmarks are the author's <main> and <nav>.
7. Jig as a block, in kit/blocks/jig/.
   - What moves: the page's inline script (the IIFE: dials, canvas markup, solver, change set, window.jig), which becomes class BlockJig and runs in connected(). Plus a manifest, a define file importing the 16 component define files, and jig.css, which is `block-jig { display: contents }` and nothing else.
   - What stays in jig/: jig.src.html (head, palette, faces, the panel CSS with its length literals, the build marks, and the panel markup as the `panel` region), kit.js (now `import '../kit/blocks/jig/jig.define.js'` plus registerIcons), CLAUDE.md, and dist/jig.html at the same path.
   - The page body becomes: <block-jig sha256="__TOKENS_SHA__" version="__VERSION__"><aside data-part="panel" class="jig" data-jig="system">…</aside><main data-part="stage" class="stage"><div id="host" data-jig-canvas>…</div></main><script type="application/json" data-part="homes">/*HOMES*/{}</script></block-jig>
   - So the jig's ~20 check lines, the published page, the Q7 deny rule and the docs/registry.ts row keep their path.
8. Layer guides, each with Consume and Author, at most 60 lines, written by L1 before any layer is built: kit/recipes/CLAUDE.md, kit/blocks/CLAUDE.md, kit/shells/CLAUDE.md. Each states its layer's rules, so the guides already at budget get only in-place edits.
9. What check adds, all driven by the registries so later lanes write nothing under scripts/:
   - every registry, private ones included, lists every folder;
   - tag prefix rule, exact define-file shape, no shadow root or <slot>;
   - every stylesheet: @layer kit, no px above 2, token-block rules with the layer's stem;
   - class files of shells and private components: no var(--, no px above 2;
   - a recipe's `script` exports what it declares;
   - `uses` compared with what esbuild bundles from the define file;
   - pages (demo, jig, kit/test, including html module scripts) may not import a private components/ folder;
   - the page-links line covers every demo/*.html, block and shell tags and recipe selectors;
   - every CLAUDE.md at any depth counts against the budget;
   - the props and headless lines run over all four registries;
   - every demo/*.html loads clean and defines every ui-, block- and shell- tag;
   - `--only pages` runs the demo and jig part.
10. No fan-out. L1 is the machine gate; every L1 rule is first proved on in-memory fixtures. Each later lane is the first instance of its layer, so each gets a review by risk.

STEPS
L1 layers (scaffold). Folder: scripts/. Agent: general, opus. Review: one (medium, everything leans on it).
  Files:
    kit/manifest.ts
    kit/recipes/registry.ts, kit/blocks/registry.ts, kit/shells/registry.ts (empty lists)
    kit/recipes/CLAUDE.md, kit/blocks/CLAUDE.md, kit/shells/CLAUDE.md
    scripts/check.mjs
    scripts/lib.mjs: recipes(), blocks(), shells(), privateComponents(), kitCss(ids) replacing componentCss; jigBundle().ids covers every layer; jigHtml stays exported
    package.json: exports ./recipes/*, ./blocks/*, ./shells/*; sideEffects ./kit/**/*.define.js
    kit/test/suite.js: FILES gains recipe-dialog, shell-app, block-jig
    kit/test/recipe-dialog.test.js, kit/test/shell-app.test.js, kit/test/block-jig.test.js: a header comment only, owned later by L2, L3 and L4
    docs/loops/layers/result.md
  Contract: the types in DESIGN 1–3. ComponentManifest's tag comment allows <prefix>-<owner>-<id>.
  A page observes: nothing. jig/dist/jig.html and demo/dist/demo.html rebuild byte-identical.
  Proof:
    - New line "layers: the block, shell and recipe rules catch each fault in their fixtures". Each of these is red, and a commented-out form of each import stays green:
      an unlisted folder; a ui- tag on a block; a define file that registers two tags; `uses` missing an imported component, or naming one that is not imported; a recipe script missing an export; a page html importing a private folder; a 3px value in a block's CSS; a nested CLAUDE.md of 61 lines; a page using shell-x without linking the CSS of something it uses.
    - npm run check:static green.
    - At the gate: the same pass count plus the new lines in three engines; `git diff --exit-code jig/dist demo/dist` after a build.
  Depends on: loop/test-split and loop/contrast merged (both write scripts/check.mjs).

L2 dialog-recipe. Folder: kit/. Agent: general, opus. Review: one (high: kit/core, focus, timing). This is the reviewed pilot of the layers.
  Files:
    kit/core/dialog.js (header documents its surface)
    kit/recipes/dialog/dialog.css, kit/recipes/dialog/dialog.manifest.ts
    kit/recipes/registry.ts
    kit/test/recipe-dialog.test.js
    docs/loops/dialog-recipe/result.md
  Contract: dialog.manifest.ts:
    - element dialog; selector dialog.dialog; css dialog.css; script kit/core/dialog.js.
    - exports: openDialog(dialog, {modal}) → Promise<string>.
    - children (all by author): heading, description, the body (unmarked), actions.
    - tokens: --border, --dialog-padding, --dialog-radius, --line-title, --page-margin, --row-gap, --surface-padding, --text-title.
    - colors: bench, ink, edge, muted.
    - properties --recipe-dialog-{padding, radius, gap, border-width, border-color, bg, fg, heading-font-size, heading-line-height, heading-font-weight, description-fg, actions-gap, inset}. Each fallback is the card's for the same token; colours fall back to the colour manifest's named colour.
    - a11y: role dialog, named by aria-labelledby; keys Escape and Tab (native).
  Proof, in kit/test/recipe-dialog.test.js, three engines, via --only recipe-dialog:
    - At F = 10, 14 and 22: padding from the outer edge, radius, the heading-to-body gap, the actions gap and the heading size each equal a probe of their token.
    - A trusted click on ui-button value="ok" in the method="dialog" form resolves "ok".
    - Escape resolves "".
    - Focus is inside the dialog while it is open, and on the opener after close.
    - A second call while open neither throws nor opens anything.
    - openDialog(div) rejects with TypeError.
    - A ui-select inside the open modal shows its list above the dialog (elementFromPoint hits a ui-option) and a pick sets its value. Escape order with the list open is measured and written in the manifest notes.
    - The headless line for the recipe passes.
  Depends on: L1.

L3 app-shell. Folder: kit/. Agent: builder. Review: one (medium).
  Files:
    kit/shells/app/app.js, app.define.js, app.css, app.manifest.ts
    kit/shells/app/components/registry.ts
    kit/shells/app/components/sidebar/sidebar.js, sidebar.define.js, sidebar.css, sidebar.manifest.ts
    kit/shells/registry.ts
    demo/shell.html, demo/shell.js (new files)
    kit/test/shell-app.test.js
    docs/loops/app-shell/result.md
  Contract, app.manifest.ts:
    - tag shell-app; base UIElement; props none.
    - regions: sidebar (not required), main (required).
    - uses: no components, no recipes; private [sidebar].
    - tokens --border, --page-margin; colors paper.
    - properties --shell-app-{bg, min-height, main-padding, main-gap}.
    - a11y role null.
  Contract, sidebar.manifest.ts:
    - tag shell-app-sidebar; level region.
    - children head, body, foot (all by author).
    - tokens --border, --region-padding; colors bench, line.
    - properties --shell-app-sidebar-{padding, gap, width (auto), bg, border-width, border-color, max-height}.
  Proof, three engines, at F = 10, 14 and 22, with values from probes:
    - Sidebar and main touch (sidebar right edge = main left edge, within 0.01).
    - Each sidebar part is --region-padding from the sidebar's outer edge, and the parts are --region-padding apart.
    - Main's children are --page-margin from its edge and --page-margin apart.
    - The sidebar is as wide as its content plus padding; --shell-app-sidebar-width set on an ancestor sets its width.
    - With no sidebar, main fills the shell.
    - In a frame, after a scroll of twice the frame's height, the sidebar's top is at the frame's top.
    - demo/shell.html passes L1's load, defined-tags and links lines (--only pages).
  Depends on: L1.

L4 jig-block. Folder: kit/ (kit/blocks/jig) and jig/. Agent: general, opus. Review: one (medium: a move, but a published page).
  Files:
    kit/blocks/jig/jig.js, jig.define.js, jig.css, jig.manifest.ts
    kit/blocks/registry.ts
    jig/jig.src.html, jig/kit.js, jig/CLAUDE.md
    kit/test/block-jig.test.js
    docs/loops/jig-block/paint-jig.mjs, docs/loops/jig-block/result.md
  Contract, jig.manifest.ts:
    - tag block-jig; base UIElement; props sha256 "" and version "".
    - regions panel, stage, homes, all required.
    - uses: the 16 components jig/kit.js imports today; no recipes; private none.
    - tokens, colors and properties: none. a11y role null.
    - notes: it sets window.jig = {changeSet, importSet} on connect; with no panel it does nothing; its look is its page's.
    - The jig/CLAUDE.md contract (data-jig, data-jig-canvas, data-jig-constant on ui-number) is unchanged.
  Proof:
    - Every existing jig line of check passes, unedited, in three engines (--only pages in the lane, then the gate).
    - paint-jig.mjs (adapted from paint.mjs, whose whole-body snapshot fails on the added element by count) compares panel and stage against aside.jig and main.stage at main's tip before the move, light and dark, three engines: 0 differences.
    - kit/test/block-jig.test.js: a block-jig with no regions connects with no error and leaves a sentinel window.jig in place.
    - L1's lines: manifest, `uses` equal to the define file's imports, block-jig in the jig bundle and defined on the page.
  Depends on: L1.

PARALLEL  L1 runs alone. After it merges, L2, L3 and L4 can run at once: they write no common file and nothing under scripts/. Gates run one at a time, in the order L3, L2, L4 (the jig last, after the layer rules have had one real user).

ORCHESTRATOR FOLDS
- At L1:
  - kit/CLAUDE.md (59/60): merge the tree line into "components/registry.ts …; recipes/, blocks/, shells/: the layers above, each with a CLAUDE.md".
  - scripts/CLAUDE.md (60/60): in-place edits only, to the "Layers, lowest first" line, entry files and --only pages.
  - Root CLAUDE.md: the kit row of the table, and "Add to the registry" gains recipe, block and shell.
  - docs/decisions.md D27: the layers, name stems, block define files, the script-rule split.
  - docs/STATE.md: drop "pages are not read" from the layer gap.
- At L2:
  - docs/decisions.md D28: Modality, the D22 exceptions for the native dialog and table, and the floor Chrome 129 / Firefox 147 / Safari 26. Nothing in this goal uses anchor positioning.
  - demo/index.html: a "Dialog recipe" card in Recent builds (drop the oldest) and the dialog.css link.
  - demo/demo.js: an openDialog import and the button that opens it.
  - Gate again, since this is more than docs.
- At L3:
  - demo/CLAUDE.md: shell.html and shell.js.
  - Q2's head becomes "blocks the App Shell's lengths (sidebar width, rail, breakpoint, header, measure)", keeping check's "asked …; blocks …" form.
- At L4: docs/STATE.md (the jig is a block; its literals are still a Known gap). docs/registry.ts is unchanged.
- At the end:
  - package.json 0.31.0, then build (stamps jig/dist) and the demo card's version, then gate.
  - a new entry in the register holding the picks below, and the run board.

PICKED, NOT CONFIRMED
1. The helper is in kit/core/dialog.js, not in the recipe folder.
2. Name stems are --recipe-<id>-* (because --dialog-padding and --dialog-radius are already tokens) and --<tag>-* for blocks, shells and private components.
3. A block's or shell's define file imports what it uses. This differs from D23, where a component's define file registers its own tag only.
4. `uses.recipes` is checked one way for a CSS-only recipe and both ways for one with a script.
5. The script rules (no var(--, no px above 2 in the class) do not bind blocks, because the jig reads and prints token values. The stylesheet rules bind every layer.
6. The jig's look, palette and panel markup stay on its page; jig.css is display: contents; the base stamps are attributes plus a JSON homes part; jig/ stays the page folder.
7. Dialog:
   - data-part children, not classes, with ui-card[level="dialog"]'s values;
   - gap --surface-padding; max size from --page-margin;
   - the browser's backdrop; no backdrop-click close;
   - it resolves to returnValue; the helper guarantees focus return;
   - a dialog removed while open behaves as each engine does, as stated in the manifest.
8. Shell:
   - regions sidebar and main only, no header;
   - sidebar parts head, body and foot;
   - sidebar width `auto`, sticky, max height 100dvh;
   - sidebar bench with a line on its end edge, main paper;
   - no roles of their own; folder name app.
9. The level 'region'.
10. Test file names recipe-dialog, shell-app and block-jig. Tests load their own CSS; kit/test/index.html is unchanged.
11. demo/shell.html is not built into a single file and not published.
12. sideEffects ./kit/**/*.define.js.
13. D28 records the anchor-positioning floor now, though no code here needs it.
14. Nested CLAUDE.md files count against the budget.
15. The native table is recorded in D28, not built.

WAITS FOR Q2  All of these are left unbuilt. The shell's proofs measure only --region-padding, --page-margin and flush.
- the sidebar width token and its value;
- a collapsed rail width;
- the breakpoint at which the sidebar becomes a drawer, and that drawer recipe;
- a header or top-bar region and its height;
- a content max width (measure);
- the jig's 404px panel column and 900px breakpoint, if it ever moves onto the shell.

RISKS
- scripts/check.mjs is also written by loop/test-split (it already changed check.mjs, scripts/CLAUDE.md, kit/CLAUDE.md and kit/test) and by loop/contrast, so L1 queues behind both. Agent-bridge lanes may add to kit/test/suite.js FILES, and possibly to kit/manifest.ts or check.mjs; fold those as one-line merges.
- A partial `--only` run skips the demo and the jig, so until L1's --only pages lands, L3 and L4 see their page lines only at the gate.
- Jig move:
  - var-scoped IIFE code becoming a module;
  - document listeners through this.listen, and a reconnect that restarts the jig from its base;
  - window.jig must be set within check's 15s wait;
  - the props line must not crash on a regionless block-jig;
  - the HOMES mark now sits inside a JSON script;
  - Q7 still blocks republishing, so check's stale line stays.
- Dialog:
  - Escape with a ui-select list open inside a modal (popover against the dialog's close watcher). If the dialog closes first, it is recorded as a Known gap and the fix is the select's own lane; select.js is not in L2's files.
  - The method="dialog" submit goes through requestSubmit(submitter) (kit/components/button/button.js:52), so it must be driven in three engines.
  - The WebKit locked-screen mouse issue ("Not verified") can fake red drive clicks.
- Shell: sticky positioning inside the suite stage, `:has()`, and 100dvh in the headless frames.
- The budget folds: kit/CLAUDE.md is at 59 of 60 and scripts/CLAUDE.md at 60 of 60, so a second line from the bridge goal would force a merge.
- Known gaps touched: the layer line's unread pages (closed by L1); the jig panel's literals (unchanged, now in the page beside the block); "no component for sidebar nav rows" (the shell demo uses quiet ui-buttons in a nav).
```

