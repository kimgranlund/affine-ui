# @affine-ui/tokens

**Start at [`@affine-ui/catalog/index.json`](https://cdn.jsdelivr.net/npm/@affine-ui/catalog@__VERSION__/index.json)**: every component, pattern, block and shell, when to use it, the files it loads, what it needs at run time, and a whole page that loads any of them with no bundler.

The token stylesheets of Affine UI: every length is a line of the font size of its scope, with the colour scales, motion, seven themes and the page base. Stylesheets, the tokens as DTCG JSON, and a theme of your own from a few values, by the command `affine-ui-theme` or the function `themeCss`.

## Quick start: from a CDN, no install

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@__VERSION__/all.css">
```

One link gives a page the whole system: `--control-height` and the other lengths, the colour roles, motion, the page base, and `@layer base, kit;` ordering the layers. jsDelivr serves each published file at its path in the package (unpkg too, at `https://unpkg.com/@affine-ui/tokens@__VERSION__/`), so any file in the table below links the same way. Pin the version, and the same one as the kit's.

## Install

```bash
npm install @affine-ui/tokens
```

The kit, `@affine-ui/kit`, depends on this package at the same version; the kit is still headless without it.

## Quick start: with a bundler

```js
// main.js
import '@affine-ui/tokens/all.css';
```

```bash
npx esbuild main.js --bundle --outdir=dist
```

You see `dist/main.css` holding the same system. Vite, Rollup and the others resolve the bare specifier through the package's `exports` the same way: a CSS import in a module, or `@import '@affine-ui/tokens/all.css';` in a stylesheet Vite processes. Every export is its file's path, so a bundler, an import map and a CDN read one specifier.

## Which file for what

| File | Use it when |
|---|---|
| `all.css` | You want the whole system in one link: `geometry.css`, `color.css`, `motion.css` and `reset.css` concatenated in that order, never imported. |
| `geometry.css` | You want the lengths, the type roles, elevation and the grid. |
| `color.css` | You want the colour roles and the paint of the materials. |
| `color.srgb.css` | Your screen or tool wants sRGB: the scales' steps in sRGB, instead of `color.css` or after it. |
| `motion.css` | You want the durations and easing. |
| `reset.css` | You want the page base, and the class `visually-hidden`: text a screen reader reads and the page does not show (a table's caption). A skip link with it shows while it has focus. |
| `palettes.css` | You want every Radix family as `--<family>-1` to `12`, after `color.css`. |
| `fonts.css` | You want the faces: Inter, Inter Tight and IBM Plex Mono from Google Fonts, linked after the token files. |
| `themes/<id>.css` | You want one of seven themes (`affine`, `editorial`, `glass`, `mauve-violet`, `sage-teal`, `soft-roomy`, `square-dense`), linked after the token files, with `data-affine-theme="<id>"` on the root. |
| `groups/<id>.css` | You want one token group alone (`control`, `radius`, `type`, `small`, `levels`, `tiers`, `layout`, `popup`, `page`, `elevation`, `color`, `materials`, `motion`). A group that reads another's properties holds that group first, so each file loads alone and any combination works in any order. Use them or the system files, not both. |
| `registry.json` | You want what each token is for: every group (its system, layers and file), each token's value or formula and its line in F (`2F - 8`), what it is for, when not to use it and what to use instead, and every theme with the attributes its root needs and what it overrides. |
| `scale.js`, `scale.data.js` | You want a whole scale from one colour, your brand's: `colorScale('#0f766e')` (below). The data file holds the source families it is shaped by. |
| `theme.js`, `theme.data.js` | You want a theme of your own from JavaScript, in a build or a page: `themeCss({ accent: '#0f766e' })` (below). The data file holds the constants, families and themes it reads; `design.js` and `calc.js` are its and `values.js`'s own parts. |
| `values.js` | You want the lengths as numbers with no browser, for a test, a native app or a drawing tool: `tokenValues(14)['--control-height']` is 30 (below). |
| `light.tokens.json`, `dark.tokens.json` | A tool reads the W3C Design Tokens format (Format and Color modules 2025.10), one file per scheme (below). |
| `bin/theme.mjs` | You want a theme of your own, from a design as JSON or a jig change set: run it as `npx --yes -p @affine-ui/tokens affine-ui-theme` (below). |
| `llms.txt` | You read the CDN folder and want where to start: the catalog's index first, then this package's main files and the other packages' `llms.txt`. |
| `CHANGELOG.md` | You want what changed in each version. |

## A colour scale from one colour

```js
import { colorScale, scaleCss } from '@affine-ui/tokens/scale.js';

const css = scaleCss('accent', colorScale('#0f766e'));
```

`colorScale(color, { neutral })` gives `{ light, dark }`, each with steps `1` to `12`, their alphas `a1` to `a12`, and `contrast`, the text on step 9. `scaleCss(name, scale)` writes them as `--color-<name>-1` and on, for a stylesheet linked after the token files; the names the system reads are `neutral`, `accent`, `critical`, `warning`, `success` and `information`. It needs no browser, so it runs in a build or in a page.

Step 9 is your colour itself, except in a scheme whose page it would sink into: a deep colour is lightened in the dark scheme, a pale one darkened in the light. With `{ neutral: true }` the colour only tints a grey. Nothing measures contrast: check a text pair you depend on.

## The lengths as numbers

```js
import { tokenValues } from '@affine-ui/tokens/values.js';

tokenValues(14)['--control-height']; // 30
tokenValues(16, { '--control-mg': 1.2 })['--control-height']; // the same control, roomier
```

`tokenValues(size, constants)` gives every token that is a length, in px, by its CSS name. `size` is the font size F of the scope, any number above 0. `constants` holds what a page changes: constants, or a whole design (below), whose `theme`, `spacing` and `curvature` set constants; its own `F` and its colours are not read. `{ '--tiers-base': 1.5 }` gives the content tier's spacing (2 the brand tier's); a tier also makes the text larger, so add that to `size`.

The numbers are the formulas' own, never rounded. It needs no browser. A constant that does not fit throws an `Error` that names each fault.

## Tokens as DTCG JSON

`light.tokens.json` and `dark.tokens.json` (each token with its purpose as `$description`, from the same guide as `registry.json`) are the tokens in the [W3C Design Tokens format](https://www.designtokens.org/tr/2025.10/format/) (2025.10, value objects), generated from the same manifests as the stylesheets. A token is at `<group>.<name>`, the group's id and the custom property less its dashes: `control.control-height` is `--control-height`.

- **Lengths are resolved at F = 14px**, the root's default, exact and never rounded (every line in F has a coefficient that is a multiple of 0.25), as `dimension` tokens. A derived token keeps its CSS `formula` and its `line` in F under `$extensions` with the key `io.github.kimgranlund.affine-ui`; a constant carries neither. Durations and the easing are `duration` and `cubicBezier`; a factor is a `number`; the focus ring is a `border`.
- **Colour steps keep their OKLCH components digit for digit** (no hex), and an alpha step is sRGB with its alpha; a role is a reference (`{color.neutral-9}`), so each file holds one scheme's pick. Themes and palettes are left out.
- **What the format cannot hold exactly stays CSS**, as strings in the root's `$extensions` under `css`, with that scheme's `light-dark()` picked: rgb paints with an alpha, `color-mix()` paints, the elevation casts and their shades, `--radius-corner-style`, and the few percentages and keywords. Each relief role is set only by a `data-material` scope and is left out; the root's `excludes` says which names.

## Your own theme

A theme is a stylesheet of what you changed: a colour, a size, a shadow. `affine-ui-theme` writes it from a file, a design or a change set.

### Start a linked theme

```js
import { newDesign, themeCss, themeAttributes } from '@affine-ui/tokens/theme.js';

const design = newDesign({ F: 16, heightSteps: 10, spacing: 1, toolbarGapUnits: 1 });
const css = themeCss(design);
const attributes = themeAttributes(design);
```

The matching JSON is `{"profile":"linked","F":16,"heightSteps":10,"spacing":1,"toolbarGapUnits":1}`. Run the command below and copy the attributes from the CSS header, including `data-profile="linked"`. This gives a 40px nominal height and 10px padding and part gap. Only a `.scope[data-affine-spacing="toolbar"]` changes its part gap to 5px. Omit `toolbarGapUnits` to inherit again.

- Use 7, 8 (standard), 9, 10 or 12 for `heightSteps`, each a quarter of the local body size. Each of `sidePaddingUnits`, `iconPaddingUnits` and `partGapUnits` starts at 2 eighths of the nominal height. `textPadding: "thirds"` replaces the exposed text padding with (height + capped radius) / 3. It leaves icons and gaps alone.
- Linked `spacing` takes 0.75, 1 or 1.25 and scales the space outside controls. `layoutFactor` takes precedence. `curvature` scales the default radius of 1.5 units, with 2 giving a pill. `corner` wins over it and accepts `square`, `linked` or `pill`. An explicit `radiusUnits` wins over both. The result is capped at half the height. A component property such as `--button-part-gap` wins locally.
- Test one region with `class="scope" data-profile="linked"` in browsers with CSS `@scope`. Remove the attribute to restore inheritance. Saved JSON without a profile, bundled themes and pages without the attribute stay classic. For a nested exception put `data-profile="classic"` on a scope. To roll a whole theme back, restore the saved JSON and its root attributes together.
- The registry includes linked formulas alongside classic ones. The light and dark DTCG files retain their classic values and carry linked dimensions at 14px in `$extensions["io.github.kimgranlund.affine-ui"].linked`. Keep fractional lengths when importing.

### From a design

A design is one flat JSON object. The token editor (on the site's Prototypes tab) writes it, and so can you or an agent:

```json
{
  "F": "16px",
  "accent": "#0f766e",
  "neutral": "sage",
  "curvature": 0.5,
  "--control-margin-offset": "-2px"
}
```

Save it as `design.json`, then:

```bash
npx --yes -p @affine-ui/tokens affine-ui-theme design.json --id mine > mine.css
```

`--yes` matters: without it npx asks before it installs, and the question goes into `mine.css` instead of the screen.

Link `mine.css` after the token files, and put the attributes its first comment names on the root: `data-affine-theme="mine"`, and a material or a scheme where the design has one.

| Key | Value |
|---|---|
| `F` | The font size every length derives from, 8px to 40px. Left out, it is 14px. |
| `theme` | A theme to start from, such as `glass`. |
| `scheme` | `light` or `dark`, to force one. |
| `neutral`, `accent`, `critical`, `warning`, `success`, `information` | A colour as `#rrggbb`, or a family's name such as `teal`. The whole scale is made from it. `neutral` takes only a tint, or a grey family. |
| `spacing` | In classic designs, 0.5 to 3 in steps of 0.5: the room between fields and inside cards, dialogs and the page. |
| `curvature` | 0 to 2 in steps of 0.25: 0 is square, 2 makes every control a pill. |
| A constant | A value of its default's kind, within its limits. The constants are the table below, without the `materials` group. |

A constant wins over `spacing` and `curvature`, those win over the theme, and the theme over the default. If anything in the file does not fit, the command names each fault, writes nothing and exits 1.

### From JavaScript

```js
import { themeCss, themeAttributes } from '@affine-ui/tokens/theme.js';

const design = { F: '16px', accent: '#0f766e', neutral: 'sage', curvature: 0.5 };
const css = themeCss(design, { id: 'mine' });
const root = themeAttributes(design, { id: 'mine' }); // { 'data-affine-theme': 'mine' }
```

`themeCss(design, { id })` gives the stylesheet the command writes, but for the words in its first comment that say what wrote it. `themeAttributes(design, { id })` gives the attributes the root carries, a material and a scheme too where the design has one. `id` is `mine` when left out. It needs no browser and reads no file, so it runs in a build, on a server or in a page. A design that does not fit throws an `Error` whose message names each fault. It takes a design only: a jig change set goes to the command.

### From a jig change set

Use the jig to adjust a profile, its ratios and the advanced constants. Save the change set and run this command.

```bash
npx --yes -p @affine-ui/tokens affine-ui-theme change-set.json --id mine > mine.css
```

For a **linked** export, `context.profile` is `linked` and `context.spacing` holds the height steps, layout factor, corner and padding ratios, the thirds switch and any local toolbar gap. The command checks the base version and the named theme's constants, then writes a design. Copy its root attributes from the header. Put `class="scope" data-affine-spacing="toolbar"` on the toolbar that should take the local gap. Reset the toolbar in the jig and export again to restore inheritance.

For a **classic** export, link `mine.css` after the token files and put `data-affine-theme="mine"` on the root. It holds only the constants the set moved, each with the set's note as its reason, and the elevation casts again when an elevation constant moved (the casts are generated from the constants, so a shadow follows them). The same set always gives the same file.

Open the [jig](https://affine.nonoun.io/jig/), tune it and take the JSON from **Change set… → Copy as prompt**, or write one by hand:

```json
{
  "$schema": "jig.changeset/1",
  "base": { "version": "__VERSION__" },
  "context": { "theme": "affine" },
  "changes": [
    { "home": "tokens/control/control.css --control-mg", "from": 1, "to": 1.2 }
  ],
  "note": "Roomier controls"
}
```

This set makes a control 32px tall at 14px text, against 30 (measured with the bin's output linked after the token files).

The bin refuses a classic change set, with a sentence and exit 1: one made against another version than `__VERSION__` (`base.version`), a set made under another theme than Affine (`context.theme`), a change with no `from` or a `from` that is not the constant's value in these tokens, a set with `overrides` (a pinned derived value is no input), a set with no `note`, a call with no `--id`, and any result the system's own theme rules refuse: a constant that does not exist, a derived token, a colour role, a value of another kind than its default. A change whose `from` equals its `to` writes nothing.

### Theme inputs

The constants a theme may set, from the system's own rules. A colour role or step, a relief role and a derived token are not inputs. A value keeps the kind of its default: a number, a length in `px`, a time or a keyword.

__THEME_INPUTS__

## More

- Source, issues and the other packages: [the repository](https://github.com/kimgranlund/affine-ui); [the root README](https://github.com/kimgranlund/affine-ui#readme) has the getting-started examples.
- Version __VERSION__, MIT.
