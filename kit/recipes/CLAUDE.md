# kit/recipes/

Markup and CSS patterns with no element of their own: a native element and a class (`<dialog class="dialog">`), styled by one stylesheet, sometimes with a script that drives it. Blocks, shells and pages use them; a component never does.

```
registry.ts             every recipe
<id>/<id>.css           its look: plain CSS in the cascade layer `kit`, every selector starting at its selector
<id>/<id>.manifest.ts   its contract, typed by RecipeManifest (kit/manifest.ts)
```

A recipe's script, if it has one, lives in `kit/core/` (the dialog's is `kit/core/dialog.js`): the manifest's `script` names it from the root.

## Consume

- Read `<id>/<id>.manifest.ts`: `element`, `selector`, `children` (the `data-part` children you write), `exports`, `a11y`, `example`.
- Link the token files, then `kit/recipes/<id>/<id>.css` after the CSS of the components inside it. Write the markup as the `example` shows: the element, its class and its parts.
- If it has a `script`, import the names in `exports` from that file. Nothing registers a tag.
- Restyle by its public names (`--recipe-<id>-<role>`) on the element or any ancestor, or by plain CSS outside a layer.

## Author a recipe

1. Make `<id>/<id>.css` and `<id>/<id>.manifest.ts` (`defineRecipe` from `kit/manifest.ts`), and add the manifest to `registry.ts`.
2. `element` is the native tag; `selector` starts with it (`dialog.dialog`). Every rule sits inside `@layer kit` and every selector starts at `selector`.
3. Properties, as a component's (`kit/CLAUDE.md`, Properties), but on `selector` and with the stem `recipe-<id>`: the first rule in `@layer kit` is `/* tokens */` and one rule on `selector`, one `--_recipe-<id>-<role>: var(--recipe-<id>-<role>, <default>);` per line. The `recipe-` stem keeps clear of tokens such as `--dialog-padding`.
4. `tokens` and `colors` list what the stylesheet reads; `properties` lists the public names with their defaults, or is empty if the stylesheet reads no token.
5. A `script` exports every name in `exports`; `check` reads its exports with esbuild. A recipe creates nothing: every child is `by: "author"`.
6. When a recipe's part sets its own font size, write its length fallbacks as `calc(Nem / size)`, because a fallback resolves on the part, not the root.
7. When a recipe draws an inline box as tall as the line, test the height of a line that holds it, because `vertical-align: middle` grows that line by a different fraction in each engine.
8. A manifest may list `examples` (title, markup, optional `state` of `hover` or `focus-visible`): the reach lines mount each as a case, so a property that only a variant or a state reads needs an example that shows it.
9. Test it in `kit/test/recipe-<id>.test.js` (in `kit/test/suite.js`), loading its own CSS. `--only recipe-<id>` runs that file and its headless line.

Rules `check` holds (`scripts/check.mjs`, section layers):
- every folder holds `<id>.manifest.ts`, and the registry, a default export, lists it;
- the stylesheet is all in `@layer kit`, starts every selector at `selector`, has no `px` above 2, and keeps the token-block rules with the stem `recipe-<id>`;
- the manifest's tokens, colours and properties equal the stylesheet; the script exports what the manifest declares;
- a block or shell that bundles a recipe's script names the recipe in `uses.recipes`, and one that names a recipe with a script bundles it. A CSS-only recipe in `uses` is checked only to exist;
- a page under `demo/` (and `kit/test/parse.html`) that uses the recipe, its element with its class in the page or its scripts, links its CSS;
- with `properties`, the recipe lays out the same with and without the token files at 16px (the headless line, from its `example`, so the example must be visible: an `open` dialog).
