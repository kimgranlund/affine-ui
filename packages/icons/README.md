# @affine-ui/icons

**Start at [`@affine-ui/catalog/index.json`](https://cdn.jsdelivr.net/npm/@affine-ui/catalog@__VERSION__/index.json)**: every component, pattern, block and shell, when to use it, the files it loads, what it needs at run time, and a whole page that loads any of them with no bundler.

The icons of `ui-icon` as ES modules. Each module exports one string, `d`, the path data of one icon on a 256 by 256 grid, in the weight its size draws (small bold, medium regular, large light). By default `ui-icon` fetches an SVG file from jsDelivr the first time it draws a name; a page whose content security policy allows no such fetch, or that wants no request for an icon, takes the path data from this package instead. It is optional and holds no code: `@affine-ui/kit` lists it as an optional peer, so install both at the same version.

## Install

```bash
npm install @affine-ui/kit @affine-ui/icons
```

## Quick start: from a CDN, no install

The kit's loader page, with the icon source set to the modules before the loader starts. A name that is not registered is then imported from this package beside the kit, at the kit's version (`@affine-ui/kit@__VERSION__` reads `@affine-ui/icons@__VERSION__`), and drawn; nothing is fetched as SVG, and the page needs no import map entry for this package:

```html
<!doctype html>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@__VERSION__/all.css">
<script type="importmap">
{ "imports": { "@affine-ui/kit/": "https://cdn.jsdelivr.net/npm/@affine-ui/kit@__VERSION__/" } }
</script>
<script type="module">
  import { startLoader } from '@affine-ui/kit/core/loader.js';
  import table from '@affine-ui/kit/core/loader.data.js';
  import { setIconSource } from '@affine-ui/kit/components/icon/icon.js';
  setIconSource('module');
  startLoader(table);
</script>
<ui-icon name="user" size="sm"></ui-icon>
<ui-icon name="user" size="md"></ui-icon>
<ui-icon name="user" size="lg"></ui-icon>
```

Pin the version in every address: the kit and the icons move together. To take the icons from elsewhere, add an import map entry for `@affine-ui/icons/`: when the page's import map (or a bundler) resolves it, `ui-icon` imports `@affine-ui/icons/<weight>/<name>.js` through it instead. A kit installed in `node_modules` finds the icons installed beside it; where a bundle has moved the kit's files, map the package or register the icons as below.

## Quick start: with a bundler

Import the path data you use and register it for its weight. A bundler follows the static import, so only those icons are in your bundle:

```js
// main.js
import '@affine-ui/tokens/reset.css';
import '@affine-ui/tokens/geometry.css';
import '@affine-ui/tokens/color.css';
import '@affine-ui/kit/components/icon/icon.css';
import '@affine-ui/kit/components/icon/icon.define.js';
import { registerIcons } from '@affine-ui/kit/components/icon/icon.js';
import { d as bold } from '@affine-ui/icons/bold/user.js';
import { d as regular } from '@affine-ui/icons/regular/user.js';
import { d as light } from '@affine-ui/icons/light/user.js';

registerIcons({ user: bold }, 'bold');
registerIcons({ user: regular }, 'regular');
registerIcons({ user: light }, 'light');
```

```bash
npx esbuild main.js --bundle --outdir=dist
```

## Which file for what

| File | Use it when |
|---|---|
| `registry.json` | You want every name this package holds, the weight each size draws, the module path, the import map entry and where the path data comes from; it names `@affine-ui/catalog/index.json` as the place to start. |
| `bold/<name>.js` | You want an icon at the small size. |
| `regular/<name>.js` | You want an icon at the medium size. |
| `light/<name>.js` | You want an icon at the large size. |
| `CHANGELOG.md` | You want what changed in each version. |
| `llms.txt` | You read the CDN folder and want where to start: the catalog's index first, then this package's main files and the other packages' `llms.txt`. |

Every export is its file's path, so a bundler, an import map prefix and a CDN read one specifier. The names are Phosphor's icon names in lower case with hyphens; `registry.json` lists them all.

## Licence

MIT. The `LICENSE` file holds the licence of Affine UI and, after it, Phosphor's own notice, which covers the icon path data. The first line of each module names the source file it was made from. The repository is [kimgranlund/affine-ui](https://github.com/kimgranlund/affine-ui); the [root README](https://github.com/kimgranlund/affine-ui#readme) is the guide.
