# @affine-ui/kit

The runtime of Affine UI: light-DOM web components, patterns, blocks and shells, one CSS file each, with element types for TypeScript and JSX. Every length is a line of the font size of its scope. The token stylesheets are in `@affine-ui/tokens`, which this package depends on at the same version; the kit is headless without them.

```html
<link rel="stylesheet" href="node_modules/@affine-ui/tokens/all.css">
<link rel="stylesheet" href="node_modules/@affine-ui/kit/components/button/button.css">
<script type="module">import './node_modules/@affine-ui/kit/components/button/button.define.js';</script>
```

A bare `import '@affine-ui/kit/components/button/button.define.js'` needs a bundler or an import map; a page with neither writes the relative path above. Every export is its file's path, so a bundler, an import map prefix and a CDN (`https://cdn.jsdelivr.net/npm/@affine-ui/kit@0.40.0/components/button/button.css`) read one specifier.

- A page loads what it uses: each tag's define file and stylesheet, a base's stylesheet first (`text-field.css` before `input.css`), and a child tag's own (`ui-option` for `ui-select`); the catalog's `load` lists them.
- Or let the loader do it: `import { startLoader } from '@affine-ui/kit/core/loader.js'; import table from '@affine-ui/kit/core/loader.data.js'; startLoader(table);` links each tag's stylesheets and imports its define file the first time the tag appears, in the markup or inserted later (a container's items too, each file once). `@affine-ui/kit/core/a2ui.js` turns A2UI component JSON into this markup (`createA2ui` takes `@affine-ui/catalog/a2ui.json`).
- `@affine-ui/kit/core/*` is the shared code, `components/*`, `patterns/*`, `blocks/*` and `shells/*` the layers above it.
- JSX: `jsxImportSource: "@affine-ui/kit"` reads `jsx-runtime.js` (`jsx-dev-runtime.js` in development), or import `h` and `mount` from `@affine-ui/kit/core/jsx.js`. The exports `./jsx-runtime` and `./jsx-dev-runtime` have no extension because a compiler appends them to the import source; they are the only exports not named by their file's path.
- TypeScript: `"types": ["@affine-ui/kit/elements.d.ts"]` gives `document.createElement('ui-button')` its type and each element's properties; `@affine-ui/kit/react.d.ts` (with `@types/react` 19) adds every tag to React's `JSX.IntrinsicElements`. Element types for this package's own JSX are in `@affine-ui/catalog/jsx.d.ts`.
- Manifests, the catalog and the markup validator are in `@affine-ui/catalog`.
- Source, docs and the live pages: the Affine UI repository.

## From 0.39.0

0.39.0 was one package, `affine-ui`, never published to npm; 0.40.0 is the first published version, in three packages. The moves:

- `affine-ui` is `@affine-ui/kit`, and the token files left it for `@affine-ui/tokens`: `affine-ui/tokens.geometry.css` is `@affine-ui/tokens/geometry.css`, `tokens.color.css` is `color.css`, `tokens.color.srgb.css` is `color.srgb.css`, `tokens.motion.css` is `motion.css`, `tokens.palettes.css` is `palettes.css`, `tokens.theme-<id>.css` is `themes/<id>.css`; `reset.css` and `fonts.css` keep their names.
- `affine-ui/catalog.json` is `@affine-ui/catalog/catalog.json`; `affine-ui-catalog/validate` is `@affine-ui/catalog/bin/validate.mjs`; `affine-ui-catalog/jsx` is `@affine-ui/catalog/jsx.d.ts`.
- `affine-ui/jsx-runtime` is `@affine-ui/kit/jsx-runtime` (and `jsxImportSource` is `"@affine-ui/kit"`); a file `jsx-dev-runtime` is new.
- New: `@affine-ui/tokens/all.css`, `groups/<id>.css`, `@affine-ui/kit/elements.d.ts` and `react.d.ts`, a `CHANGELOG.md` in each package.
- The `kit/` and `tokens/` path prefixes are gone from every path (`node_modules/@affine-ui/kit/components/...`).
