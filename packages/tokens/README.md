# @affine-ui/tokens

The token stylesheets of Affine UI: every length is a line of the font size of its scope, with the colour scales, motion, seven themes and the page base. CSS only, no script.

## Install

```bash
npm install @affine-ui/tokens
```

The kit, `@affine-ui/kit`, depends on this package at the same version; the kit is still headless without it.

## Quick start

```js
// main.js
import '@affine-ui/tokens/all.css';
```

```bash
npx esbuild main.js --bundle --outdir=dist
```

You should see `dist/main.css` holding the whole system: `--control-height` and the other lengths, the colour roles, motion, the page base, and `@layer base, kit;` ordering the layers. A page with no bundler links the file instead: `<link rel="stylesheet" href="node_modules/@affine-ui/tokens/all.css">`, or `<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@__VERSION__/all.css">` from the CDN. Every export is its file's path, so a bundler, an import map and a CDN read one specifier.

## Which file for what

| File | Use it when |
|---|---|
| `all.css` | You want the whole system in one link: `geometry.css`, `color.css`, `motion.css` and `reset.css` concatenated in that order, never imported. |
| `geometry.css` | You want the lengths, the type roles, elevation and the grid. |
| `color.css` | You want the colour roles and the paint of the materials. |
| `color.srgb.css` | Your screen or tool wants sRGB: the scales' steps in sRGB, instead of `color.css` or after it. |
| `motion.css` | You want the durations and easing. |
| `reset.css` | You want the page base. |
| `palettes.css` | You want every Radix family as `--<family>-1` to `12`, after `color.css`. |
| `fonts.css` | You want the faces: Inter, Inter Tight and IBM Plex Mono from Google Fonts, linked after the token files. |
| `themes/<id>.css` | You want one of seven themes (`affine`, `editorial`, `glass`, `mauve-violet`, `sage-teal`, `soft-roomy`, `square-dense`), linked after the token files, with `data-affine-theme="<id>"` on the root. |
| `groups/<id>.css` | You want one token group alone (`control`, `radius`, `type`, `small`, `levels`, `tiers`, `shell`, `grid`, `elevation`, `color`, `materials`, `motion`). A group that reads another's properties holds that group first, so each file loads alone and any combination works in any order. Use them or the system files, not both. |
| `CHANGELOG.md` | You want what changed in each version. |

## More

- Source, issues and the other packages: [the repository](https://github.com/kimgranlund/affine-ui); [the root README](https://github.com/kimgranlund/affine-ui#readme) has the getting-started examples.
- Version __VERSION__, MIT.
