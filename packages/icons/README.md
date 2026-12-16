# @affine-ui/icons

**Start at [`@affine-ui/catalog/index.json`](https://cdn.jsdelivr.net/npm/@affine-ui/catalog@__VERSION__/index.json)**: every component, pattern, block and shell, when to use it, the files it loads and what it needs at run time.

The icons `ui-icon` draws, as ES modules: one file per icon and weight, `<weight>/<name>.js`, each exporting `d`, the path data on a 256 by 256 grid. They are generated from [Phosphor](https://phosphoricons.com), at the version `ui-icon` fetches, under its MIT licence (in `LICENSE`), in the three weights the icon's sizes draw in: `bold` for `sm`, `regular` for `md`, `light` for `lg`.

## Quick start: under a strict CSP, from a CDN

By default `ui-icon` fetches each Phosphor SVG from jsDelivr. A page whose Content Security Policy blocks `fetch` to another host (`connect-src`) but allows module scripts from it (`script-src`), such as a Claude artifact, draws nothing that way. There, import the modules instead:

```html
<!doctype html>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@__VERSION__/all.css">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/kit@__VERSION__/components/icon/icon.css">
<script type="module">
  import { setIconSource } from 'https://cdn.jsdelivr.net/npm/@affine-ui/kit@__VERSION__/components/icon/icon.js';
  import 'https://cdn.jsdelivr.net/npm/@affine-ui/kit@__VERSION__/components/icon/icon.define.js';
  setIconSource('module');
</script>
<ui-icon name="user"></ui-icon>
```

`setIconSource('module')` reads this package beside the kit, at the kit's version: `@affine-ui/kit@__VERSION__` on a CDN reads `@affine-ui/icons@__VERSION__`, and an installed kit reads the installed icons beside it. Where the kit's file has moved, in a bundle, give the folder: `setIconSource('module', 'https://cdn.jsdelivr.net/npm/@affine-ui/icons@__VERSION__/')`. Each icon a page draws is one request per weight; a name that is not an icon makes one request and draws nothing.

## Install

```bash
npm install @affine-ui/icons
```

## Quick start: with a bundler

A bundle imports the modules it draws by their bare specifiers and registers them, so it asks no host for anything:

```js
// main.js
import '@affine-ui/tokens/reset.css';
import '@affine-ui/tokens/geometry.css';
import '@affine-ui/tokens/color.css';
import '@affine-ui/kit/components/icon/icon.css';
import '@affine-ui/kit/components/icon/icon.define.js';
import { registerIcons, setIconSource } from '@affine-ui/kit/components/icon/icon.js';
import { d as user } from '@affine-ui/icons/regular/user.js';

registerIcons({ user }, 'regular');
setIconSource(null);
```

```bash
npx esbuild main.js --bundle --outdir=dist
```

Load `dist/main.js` and `dist/main.css` in a page that holds `<ui-icon name="user"></ui-icon>`: you see the user icon at the regular weight, its size `md`, and the page makes no request for it.

## Which file for what

| File | Use it when |
|---|---|
| `bold/<name>.js`, `regular/<name>.js`, `light/<name>.js` | You want one icon in one weight: `export const d`, its path data. |
| `LICENSE` | You want the licence: the build's MIT text, then Phosphor's, whose path data every module holds. |
| `CHANGELOG.md` | You want what changed in each version. |

## More

- Source, issues and the other packages: [the repository](https://github.com/kimgranlund/affine-ui); [the root README](https://github.com/kimgranlund/affine-ui#readme) has the getting-started examples.
- Version __VERSION__, MIT (the build); the path data is Phosphor's, MIT.
