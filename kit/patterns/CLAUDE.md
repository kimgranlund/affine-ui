# kit/patterns/

Markup and CSS patterns with no element of their own: a native element and a class (`<dialog class="dialog">`), styled by one stylesheet, sometimes with a script that drives it. Blocks, shells and pages use them; a component never does.

```
registry.ts             every pattern
<id>/<id>.css           its look: plain CSS in the cascade layer `kit`, every selector starting at its selector
<id>/<id>.manifest.ts   its contract, typed by PatternManifest (kit/manifest.ts)
```

A pattern's script, if it has one, lives in `kit/core/` (the dialog's is `kit/core/dialog.js`): the manifest's `script` names it from the root.

## Consume

- Read `<id>/<id>.manifest.ts` or its `### <selector>` in `kit/catalog.md`'s Patterns section (generated, D54): `use`, `avoid`, `status`, `element`, `selector`, `children` (the `data-part` children you write), `exports`, `a11y`, `rules`, `example`. `npm run validate` holds the markup to them.
- Link the token files, then `kit/patterns/<id>/<id>.css` after the CSS of the components inside it, or start the loader with `{ patterns: true }`, which links it when the selector first matches (D218, L-461). Write the markup as the `example` shows: the element, its class and its parts.
- If it has a `script`, import the names in `exports` from that file. Nothing registers a tag.
- Restyle by its public names (`--pattern-<id>-<role>`) on the element or any ancestor, or by plain CSS outside a layer.

## Author a pattern

1. Make `<id>/<id>.css` and `<id>/<id>.manifest.ts` (`definePattern` from `kit/manifest.ts`), and add the manifest to `registry.ts`. `status: "experimental"` (D52; the user promotes) and a `use` sentence are required; an `avoid`'s `instead` names an option's `use` in `kit/choices.ts`, a kit tag or a pattern's selector (`LayerAvoid`).
2. `element` is the native tag; `selector` starts with it (`dialog.dialog`). Every rule sits inside `@layer kit` and every selector starts at `selector`.
3. Properties, as a component's (`kit/CLAUDE.md`, Properties), but on `selector` and with the stem `pattern-<id>`: the first rule in `@layer kit` is `/* tokens */` and one rule on `selector`, one `--_pattern-<id>-<role>: var(--pattern-<id>-<role>, <default>);` per line. The `pattern-` stem keeps clear of tokens such as `--levels-dialog-padding`.
4. `tokens` and `colors` list what the stylesheet reads; `properties` lists the public names with their defaults, or is empty if the stylesheet reads no token.
   A rule that must change a component's part sets the component's public custom property on its tag, as a block's (`kit/blocks/CLAUDE.md`, Author, 4); `check` fails a property set under `ui-x > [data-part]`.
5. A `script` exports every name in `exports`; `check` reads its exports with esbuild. Every child is `by: "author"`, the one value `PatternManifest` allows, also a part the script creates (the toast's, made by `toast()`): its `what` says what makes it.
6. When a pattern's part sets its own font size, write its length fallbacks as `calc(Nem / size)`, because a fallback resolves on the part, not the root; or pin the part's size by a property of its own, as the sheet's label does (`--pattern-sheet-label-font-size`).
7. When a pattern draws an inline box as tall as the line, test the height of a line that holds it, because `vertical-align: middle` grows that line by a different fraction in each engine.
8. A manifest may list `examples` (title, markup, optional `state` of `hover` or `focus-visible`): the reach lines mount each as a case, so a property that only a variant or a state reads needs an example that shows it.
   It may list `rules` (ids of `RULES` in `scripts/validate.mjs`) with a counter-example each, as a component's; none is required (D55). The validator knows the pattern by its element and class: a `data-part` directly in it must be one of `children`.
9. Test it in `kit/test/pattern-<id>.test.js` (in `kit/test/suite.js`), loading its own CSS. `--only pattern-<id>` runs that file and its headless line.
10. A rule that sets `display` on the root or a part beats the UA's `[hidden]`: end with `<selector>[hidden], <selector> > [data-part][hidden] { display: none }` (`sheet.css` reaches every part) and test a hidden root and part: display `none`, height 0.
11. A part that scrolls clips a focus ring at its edge. Give its box the room: its neighbours pad themselves, so it reaches the container's edge and pads itself by the same (the sheet's body, the App Shell's sidebar body); no negative margin (D42, `check` fails on one). Its tests put a ringed control flush at the start and read where the text is.
12. The headless line renders one host 600px wide, so a fold or a column that depends on width needs a frame test of its own, with and without the token files (`frameOf` in `kit/test/pattern-sheet.test.js`).
13. When a popup needs fallbacks or must work under rtl, place it by `anchor()` insets, one per axis, mirrored under `:dir(rtl)`, never with `position-area`: an area reaches past the viewport, Firefox misplaces it under rtl, and WebKit misplaces a `@position-try` that sets `position-area: none`.

Rules `check` holds (`scripts/check/layers.mjs`; the rules are `layerLines` in `scripts/check/tokens.mjs`):
- every folder holds `<id>.manifest.ts`, and the registry, a default export, lists it;
- the stylesheet is all in `@layer kit`, starts every selector at `selector`, has no `px` above 2, and keeps the token-block rules with the stem `pattern-<id>`;
- the manifest's tokens, colours and properties equal the stylesheet; the script exports what the manifest declares;
- `uses.components` names, by id, every component whose `ui-` tag a selector of the stylesheet names, and no other (code rubric L4); absent, it names none;
- a block or shell that bundles a pattern's script names the pattern in `uses.patterns`, and one that names a pattern with a script bundles it. A CSS-only pattern in `uses` is checked only to exist;
- a page under `demo/` (and `kit/test/parse.html`) that uses the pattern, its element with its class in the page or its scripts, links its CSS;
- with `properties`, the pattern lays out the same with and without the token files at 16px (the headless line, from its `example`, so the example must be visible: an `open` dialog).
