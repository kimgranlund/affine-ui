# affine-ui

The runtime of Affine UI: light-DOM web components, patterns, blocks and shells, one CSS file each, and the token stylesheets they read. Every length is a line of the font size of its scope.

```html
<link rel="stylesheet" href="node_modules/affine-ui/reset.css">
<link rel="stylesheet" href="node_modules/affine-ui/tokens.geometry.css">
<link rel="stylesheet" href="node_modules/affine-ui/tokens.color.css">
<link rel="stylesheet" href="node_modules/affine-ui/components/button/button.css">
<script type="module">import 'affine-ui/components/button/button.define.js';</script>
```

- A page loads only what it uses: a component's `.define.js` and its `.css`, then the token files.
- `affine-ui/core/*` is the shared code, `affine-ui/components/*`, `patterns/*`, `blocks/*` and `shells/*` the layers above it.
- Manifests, the catalog and the markup validator are in the companion package `affine-ui-catalog`.
- Source, docs and the live pages: the Affine UI repository.
