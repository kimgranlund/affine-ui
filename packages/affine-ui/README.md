# affine-ui

The runtime of Affine UI: light-DOM web components, patterns, blocks and shells, one CSS file each, and the token stylesheets they read. Every length is a line of the font size of its scope.

```html
<link rel="stylesheet" href="node_modules/affine-ui/reset.css">
<link rel="stylesheet" href="node_modules/affine-ui/tokens.geometry.css">
<link rel="stylesheet" href="node_modules/affine-ui/tokens.color.css">
<link rel="stylesheet" href="node_modules/affine-ui/components/button/button.css">
<script type="module">import './node_modules/affine-ui/components/button/button.define.js';</script>
```

A bare `import 'affine-ui/components/button/button.define.js'` needs a bundler or an import map; a page with neither writes the relative path above.

- A page loads what it uses: each tag's define file and stylesheet, a base's stylesheet first (`text-field.css` before `input.css`), and a child tag's own (`ui-option` for `ui-select`); the catalog's `load` lists them.
- Or let the loader do it: `import { startLoader } from 'affine-ui/core/loader.js'; import table from 'affine-ui/core/loader.data.js'; startLoader(table);` links each tag's stylesheets and imports its define file the first time the tag appears, in the markup or inserted later (a container's items too, each file once). `affine-ui/core/a2ui.js` turns A2UI component JSON into this markup (`createA2ui` takes `affine-ui-catalog/a2ui.json`).
- `affine-ui/core/*` is the shared code, `affine-ui/components/*`, `patterns/*`, `blocks/*` and `shells/*` the layers above it.
- Manifests, the catalog and the markup validator are in the companion package `affine-ui-catalog`.
- Source, docs and the live pages: the Affine UI repository.

## From the single 0.39.0 package

- `affine-ui/catalog.json` is now `affine-ui-catalog/catalog.json`.
- The `kit/` and `tokens/` path prefixes are gone: `node_modules/affine-ui/kit/...` and `node_modules/affine-ui/tokens/reset.css` are 404 now (`reset.css` is at the root); the `exports` specifiers are unchanged.
- The manifests, the validator and the three built pages left `affine-ui`.
- New: `affine-ui/tokens.theme-*.css`, one per theme.
