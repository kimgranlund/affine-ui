# @affine-ui/tokens

The token stylesheets of Affine UI: every length is a line of the font size of its scope, with the colour scales, motion, seven themes and the page base. Stylesheets, and one bin, `affine-ui-theme`, that writes a theme of your own.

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
| `bin/theme.mjs` | You want a theme of your own from a jig change set: run it as `npx affine-ui-theme` (below). |
| `CHANGELOG.md` | You want what changed in each version. |

## Your own theme

A theme is a stylesheet of the constants you changed: the slope of a control, a radius, a motion duration. You tune them in the jig, which hands back a change set, and the bin turns that set into CSS:

```bash
npx affine-ui-theme change-set.json --id mine > mine.css
```

Link `mine.css` after the token files and put `data-affine-theme="mine"` on the root. It holds only the constants the set moved, each with the set's note as its reason, and the elevation casts again when an elevation constant moved (the casts are generated from the constants, so a shadow follows them). The same set always gives the same file.

The jig is not public yet; a link to it comes here once it is. Until then a change set is the JSON in the jig's **Change set… → Copy as prompt**, or one you write by hand:

```json
{
  "$schema": "jig.changeset/1",
  "base": { "version": "__VERSION__" },
  "context": { "theme": "affine" },
  "changes": [
    { "home": "tokens/control/control.css --slot-slope", "from": 2, "to": 3 }
  ],
  "note": "Roomier controls"
}
```

The bin refuses, with a sentence and exit 1: a set made against another version than `__VERSION__` (`base.version`), a set made under another theme than Affine (`context.theme`), a change with no `from` or a `from` that is not the constant's value in these tokens, a set with `overrides` (a pinned derived value is no input), a set with no `note`, a call with no `--id`, and any result the system's own theme rules refuse: a constant that does not exist, a derived token, a colour role, a value of another kind than its default. A change whose `from` equals its `to` writes nothing.

### Theme inputs

The constants a theme may set, from the system's own rules. A colour role or step, a relief role and a derived token are not inputs. A value keeps the kind of its default: a number, a length in `px`, a time or a keyword.

__THEME_INPUTS__

## More

- Source, issues and the other packages: [the repository](https://github.com/kimgranlund/affine-ui); [the root README](https://github.com/kimgranlund/affine-ui#readme) has the getting-started examples.
- Version __VERSION__, MIT.
