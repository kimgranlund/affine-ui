# @affine-ui/kit

The runtime of Affine UI: light-DOM web components, patterns, blocks and shells, one CSS file each, with element types for TypeScript and JSX. Every length is a line of the font size of its scope; the lengths come from `@affine-ui/tokens`, which this package depends on at the same version, and the kit is headless without them.

## Install

```bash
npm install @affine-ui/kit
```

## Quick start

```js
// main.js
import '@affine-ui/tokens/reset.css';
import '@affine-ui/tokens/geometry.css';
import '@affine-ui/tokens/color.css';
import '@affine-ui/kit/components/button/button.css';
import '@affine-ui/kit/components/button/button.define.js';
```

```bash
npx esbuild main.js --bundle --outdir=dist
```

Load `dist/main.js` and `dist/main.css` in a page that holds `<ui-button variant="primary">Save</ui-button>`: you should see a primary button, 30px tall at 14px text. Every export is its file's path, so a bundler, an import map prefix and a CDN (`https://cdn.jsdelivr.net/npm/@affine-ui/kit@__VERSION__/components/button/button.css`) read one specifier. A bare `import '@affine-ui/kit/components/button/button.define.js'` needs a bundler or an import map; a page with neither writes the relative path `node_modules/@affine-ui/kit/components/button/button.define.js`.

A page loads what it uses: each tag's define file and stylesheet, a base's stylesheet first (`text-field.css` before `input.css`), and a child tag's own (`ui-option` for `ui-select`); the catalog's `load` lists them. Or let the loader do it: it links each tag's stylesheets and imports its define file the first time the tag appears, in the markup or inserted later. It finds the files by its own address, so run it as the package's own file, through an import map as below or from the CDN, and not inside a bundle, which moves it. Save the page as `index.html` in the project root and serve the folder over http: a module script does not load from a file address in Chrome or Safari.

```html
<!doctype html>
<link rel="stylesheet" href="node_modules/@affine-ui/tokens/all.css">
<script type="importmap">
{ "imports": { "@affine-ui/kit/": "./node_modules/@affine-ui/kit/" } }
</script>
<script type="module">
  import { startLoader } from '@affine-ui/kit/core/loader.js';
  import table from '@affine-ui/kit/core/loader.data.js';
  startLoader(table);
</script>
<ui-button variant="primary">Save</ui-button>
```

## Which file for what

| File | Use it when |
|---|---|
| `components/<id>/<id>.define.js` and `<id>.css` | You want one component: the define file registers its tag, the stylesheet draws it. |
| `patterns/<id>/`, `blocks/<id>/`, `shells/<id>/` | You want a layer above the components: markup and CSS on a native element, elements that compose components, the frame of a page. |
| `core/` | You want shared code: `loader.js` and `loader.data.js` (the table it takes), `a2ui.js` (A2UI component JSON to markup; `createA2ui` takes `@affine-ui/catalog/a2ui.json`), `jsx.js` (`h`, `For`, `mount`), the signals, the agent bridge. |
| `jsx-runtime.js` and `jsx-dev-runtime.js` | You compile JSX with `jsxImportSource: "@affine-ui/kit"` (development mode reads the second). The exports `./jsx-runtime` and `./jsx-dev-runtime` have no extension because a compiler appends them to the import source; they are the only exports not named by their file's path. |
| `elements.d.ts` | You write TypeScript: `"types": ["@affine-ui/kit/elements.d.ts"]` gives `document.createElement('ui-button')` its type and each element its properties. Only the properties a manifest lists are typed: methods and custom events are not, and a named import from a kit module has no types. |
| `react.d.ts` | You write React: it adds every tag to React's `JSX.IntrinsicElements` (with `@types/react` 19, an optional peer). Element types for this package's own JSX are in `@affine-ui/catalog/jsx.d.ts`. |
| `CHANGELOG.md` | You want what changed in each version, the move from the unpublished `affine-ui` package included. |

The manifests, the catalog and the markup validator are in `@affine-ui/catalog`.

## More

- Source, issues and the other packages: [the repository](https://github.com/kimgranlund/affine-ui); [the root README](https://github.com/kimgranlund/affine-ui#readme) has the getting-started examples.
- Version __VERSION__, MIT.
