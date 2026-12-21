# @affine-ui/kit

**Start at [`@affine-ui/catalog/index.json`](https://cdn.jsdelivr.net/npm/@affine-ui/catalog@__VERSION__/index.json)**: every component, pattern, block and shell, when to use it, the files it loads, what it needs at run time, and a whole page that loads any of them with no bundler.

The runtime of Affine UI: light-DOM web components, patterns, blocks and shells, one CSS file each, with element types for TypeScript and JSX. Every length is a line of the font size of its scope; the lengths come from `@affine-ui/tokens`, which this package depends on at the same version, and the kit is headless without them.

## Quick start: from a CDN, no install

A page with no build loads the kit from a CDN. jsDelivr serves each published file at its path in the package, pinned to a version, so one import map entry takes every `@affine-ui/kit/` specifier there. The loader links each tag's stylesheets and imports its define file the first time the tag appears, in the markup or inserted later, and, started with `{ patterns: true }`, links each pattern's stylesheet the first time its selector matches (`span.badge`), a class added later too; without it the patterns are left to the page, so its own `table.table` keeps its look:

```html
<!doctype html>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@__VERSION__/all.css">
<script type="importmap">
{ "imports": { "@affine-ui/kit/": "https://cdn.jsdelivr.net/npm/@affine-ui/kit@__VERSION__/" } }
</script>
<script type="module">
  import { startLoader } from '@affine-ui/kit/core/loader.js';
  import table from '@affine-ui/kit/core/loader.data.js';
  startLoader(table, { patterns: true });
</script>
<ui-button variant="primary">Save</ui-button>
```

Save it as `index.html` and serve the folder over http (`npx serve`, `python3 -m http.server`): you see a primary button, 30px tall at 14px text. The loader finds the files by its own address, so run it as the package's own file, through an import map or from the CDN, and not inside a bundle, which moves it. unpkg serves the same paths (`https://unpkg.com/@affine-ui/kit@__VERSION__/`); a CDN that rewrites modules into its own folders, such as esm.sh, moves the loader away from the files it looks for. Pin the version in every address: the kit and the tokens move together.

Without the loader, a page loads what it uses: each tag's define file and stylesheet, a base's stylesheet first (`text-field.css` before `input.css`), and a child tag's own (`ui-option` for `ui-select`); the catalog's `load` lists them. Every export is its file's path, so a bundler, an import map prefix and a CDN (`https://cdn.jsdelivr.net/npm/@affine-ui/kit@__VERSION__/components/button/button.css`) read one specifier.

## Install

```bash
npm install @affine-ui/kit
```

## Quick start: with a bundler

Import the token files and each component's stylesheet and define file by their bare specifiers. A bundler resolves them through the package's `exports`, and none of them names a folder of your project:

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

Load `dist/main.js` and `dist/main.css` in a page that holds `<ui-button variant="primary">Save</ui-button>`: you see a primary button, 30px tall at 14px text. Vite takes the same `main.js` with no config: put `<script type="module" src="/main.js"></script>` in `index.html` and it injects the CSS imports; the root README has the Vite, Rollup, React, Vue, Svelte and Astro examples.

## Which file for what

| File | Use it when |
|---|---|
| `registry.json` | You want every part this package ships, each with its kind, tag or selector, status, the files it loads (the loader's row) and what it needs at run time; it names `@affine-ui/catalog/index.json` as the place to start. |
| `components/<id>/<id>.define.js` and `<id>.css` | You want one component: the define file registers its tag, the stylesheet draws it. |
| `patterns/<id>/`, `blocks/<id>/`, `shells/<id>/` | You want a layer above the components: markup and CSS on a native element, elements that compose components, the frame of a page. |
| `core/` | You want shared code: `loader.js` and `loader.data.js` (the table it takes), `a2ui.js` (A2UI component JSON to markup; `createA2ui` takes `@affine-ui/catalog/a2ui.json`), `jsx.js` (`h`, `For`, `mount`), the signals, the agent bridge. |
| `jsx-runtime.js` and `jsx-dev-runtime.js` | You compile JSX with `jsxImportSource: "@affine-ui/kit"` (development mode reads the second). The exports `./jsx-runtime` and `./jsx-dev-runtime` have no extension because a compiler appends them to the import source; they are the only exports not named by their file's path. |
| `elements.d.ts` | You write TypeScript: `"types": ["@affine-ui/kit/elements.d.ts"]` gives `document.createElement('ui-button')` its type and each element its properties. Only the properties a manifest lists are typed: methods and custom events are not, and a named import from a kit module has no types. |
| `react.d.ts` | You write React: it adds every tag to React's `JSX.IntrinsicElements` (with `@types/react` 19, an optional peer). Element types for this package's own JSX are in `@affine-ui/catalog/jsx.d.ts`. |
| `llms.txt` | You read the CDN folder and want where to start: the catalog's index first, then this package's main files and the other packages' `llms.txt`. |
| `CHANGELOG.md` | You want what changed in each version, the move from the unpublished `affine-ui` package included. |

The manifests, the catalog and the markup validator are in `@affine-ui/catalog`.

`ui-icon` draws a name it was not given from a Phosphor SVG file on jsDelivr. `@affine-ui/icons`, an optional peer, holds the same icons as ES modules for a page that allows no such fetch (`setIconSource('module')`) and for a bundler; install both at the same version.

## Write your own component

A component is a custom element on the kit's base class, `UIElement` from `element.js` in the core folder (it also exports `define`). The element is the control, its children are the page's own, and it has no shadow root, so its look is one stylesheet that reads the tokens. A small one has three files and a page. This one, `x-chips`, is a row of chips: the author writes the buttons, the element marks the pressed one, moves focus among them with the arrow keys, and notes when the row is wider than its room.

```mjs
// x-chips.js: the class. Importing it registers nothing.
import { UIElement } from '@affine-ui/kit/core/element.js';
import { fit } from '@affine-ui/kit/core/fit.js';
import { roving } from '@affine-ui/kit/core/roving.js';

export class XChips extends UIElement {
  static role = 'toolbar';
  static props = { value: { type: String, default: '' } };

  get chips() { return [...this.querySelectorAll(':scope > button')]; }

  connected() {
    this.use(roving, { items: () => this.chips, orientation: 'horizontal', disabled: (chip) => chip.disabled });
    this.use(fit, { read: () => this.scrollWidth > this.clientWidth, write: (crowded) => this.state('crowded', crowded) });
    this.listen(this, 'click', (event) => {
      const chip = event.target.closest('button');
      if (chip && this.chips.includes(chip) && !chip.disabled) this.proposeChange('value', chip.value, { reason: 'press', event });
    });
    this.effect(() => {
      for (const chip of this.chips) {
        const pressed = String(chip.value === this.value);
        if (chip.getAttribute('aria-pressed') !== pressed) chip.setAttribute('aria-pressed', pressed);
      }
    });
  }
}
```

```mjs
// x-chips.define.js: registers the tag, and only this tag.
import { define } from '@affine-ui/kit/core/element.js';
import { XChips } from './x-chips.js';

define('x-chips', XChips);
```

```css
/* x-chips.css: every length is a token or a fallback in em, its value at 16px text. */
@layer mine {
  /* tokens: one private name per line: a public name a page may set, then the derived token, then the fallback */
  x-chips {
    --_x-chips-height: var(--x-chips-height, var(--control-height, 2.375em));
    --_x-chips-radius: var(--x-chips-radius, var(--radius-control, 0.625em));
    --_x-chips-gap: var(--x-chips-gap, var(--control-row-gap, 0.875em));
    --_x-chips-border-width: var(--x-chips-border-width, var(--control-border, 1px));
    --_x-chips-edge: var(--x-chips-edge, var(--color-edge, lightgray));
    --_x-chips-fg: var(--x-chips-fg, var(--color-ink, black));
    --_x-chips-on-bg: var(--x-chips-on-bg, var(--color-accent, cornflowerblue));
    --_x-chips-on-fg: var(--x-chips-on-fg, var(--color-on-accent, black));
    --_x-chips-focus-ring: var(--x-chips-focus-ring, var(--color-focus-ring, 2px solid steelblue));
  }
  x-chips { display: flex; gap: var(--_x-chips-gap); overflow-x: auto; }
  x-chips[hidden] { display: none !important; }
  x-chips:state(crowded) { scroll-snap-type: x proximity; }
  x-chips > button {
    flex: none; box-sizing: border-box; height: var(--_x-chips-height); padding: 0 calc(var(--_x-chips-height) / 2);
    border: var(--_x-chips-border-width) solid var(--_x-chips-edge); border-radius: var(--_x-chips-radius);
    background: transparent; color: var(--_x-chips-fg); font: inherit;
  }
  x-chips:state(crowded) > button { scroll-snap-align: start; }
  x-chips > button[aria-pressed="true"] { border-color: var(--_x-chips-on-bg); background: var(--_x-chips-on-bg); color: var(--_x-chips-on-fg); }
  x-chips > button:focus-visible { outline: var(--_x-chips-focus-ring); }
}
```

```html
<!doctype html>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@__VERSION__/all.css">
<link rel="stylesheet" href="x-chips.css">
<script type="importmap">
{ "imports": { "@affine-ui/kit/": "https://cdn.jsdelivr.net/npm/@affine-ui/kit@__VERSION__/" } }
</script>
<script type="module" src="x-chips.define.js"></script>
<x-chips aria-label="Size" value="m">
  <button value="s">Small</button>
  <button value="m">Medium</button>
  <button value="l">Large</button>
</x-chips>
```

Serve the folder over http and load the page (a bundler takes the same files with the import map left out). Each chip is one control height tall, the row is one tab stop, Left and Right move among the chips, a click sets `value` and fires `beforechange`, then `input` and `change`, and the row notes `crowded` when it scrolls.

What each part is for:

- **Props.** `static props` lists the element's properties; each is also a kebab-case attribute, backed by a signal, so reading `this.value` inside an effect follows it. A type is `Boolean`, `Number`, `String`, `Object` or `Array`; `{ type, default, values, attribute }` adds a default, a fixed set of strings, or `attribute: false` for a property only. A subclass adds to its base's props. An attribute sets the property and a property write sets the attribute, which is absent while the property holds its default.
- **Signals.** `signals.js` (`signal`, `computed`, `effect`, `scope`, `untracked`) holds the state. A signal is read and written through `.value`, and read without following through `.peek()`. An effect runs once and again when a signal it read changes, at most once per microtask. On an element use `this.effect(fn)` and `this.computed(fn)`: they stop when it leaves the document.
- **Connected.** Start everything in `connected()`, with `this.effect`, `this.listen`, `this.use`, `this.provide` and `this.consume`. Each stops by itself on disconnect, so write no teardown. A binding is one effect that writes one thing, and only when the value differs: an observer that sees its own write loops for ever.
- **Changing a value.** Never fire `input` or `change` yourself. `this.proposeChange(key, value, { reason, event })` fires a cancelable `beforechange` first, then writes, then fires `input` and `change`, so a page can refuse a change. A property write, a form reset and a restore fire nothing.
- **States and roles.** `this.state(name, on)` turns a custom state on or off, and the stylesheet reads it as `x-chips:state(name)`. `static role` puts a default ARIA role on the element through its internals, so an author's `role` attribute still wins. Never overwrite an author's `aria-label` or `tabindex`.
- **Parts.** A part is a child marked `data-part="name"`. List one in `static parts` and `this.ensurePart(name)` returns the author's, or creates it and marks it `data-created`. Never move, wrap or remove a child the author wrote.
- **Fit.** `fit.js` (`fit`, `lengths`) decides a state from a box. `read` measures and writes nothing, and returns a verdict; `write` sets the states from it, each only where it differs. It runs at once, then when the host changes size, when anything under it changes, and when a font loads. `read` must not depend on what `write` sets: if it does, give `neutral` to put the element in the state `read` needs first. `lengths(el)` gives an element's exact lengths in CSS pixels.
- **Roving focus.** `roving.js` (`roving`, `gridNav`) gives a composite one tab stop, the arrow keys, Home, End and the Page keys. Give `items` only the items that are drawn, and name the `disabled` ones; `orientation`, `wrap` and `mode` shape it (`active` is for a list whose element keeps focus and writes `aria-activedescendant`). In focus mode roving owns the items' `tabindex`. Left and Right follow the text direction.
- **Mounting.** `this.use(behaviour, options)` mounts a plain function that returns its cleanup, as `roving` and `fit` are. Your own can be one too.
- **Style.** One file, every rule in a cascade layer of your own so a page's plain rules win (the kit's are in a layer named `kit`), every selector starting at the tag, children by `>`. Put no length literal in it: read `--control-height`, `--radius-control`, `--control-row-gap` and the other tokens of `@affine-ui/tokens`, each with an `em` fallback equal to its value at 16px text, so the element lays out the same without the token files. A rule that sets `display` beats the browser's `[hidden]`, so keep the `[hidden]` rule. Colours come from the colour tokens the same way.
- **What you get for free.** The props and their attributes; effects and listeners that stop on disconnect; `settled` (`await el.settled` waits for the effects, the observers and the fits, never the network); the change path and its events; custom states; the role; the locale in force (`this.locale`, `this.phrase(key)`); and, when you grow from `form.js` instead, the form value.
- **Test it.** Mount it in a real page or form, `await el.settled`, press real keys, and measure with `getBoundingClientRect` at more than one font size: a length that does not scale with the font is a literal.

The modules are plain JavaScript with JSDoc, and each file in the core folder opens with a comment that documents its whole surface.

## More

- Source, issues and the other packages: [the repository](https://github.com/kimgranlund/affine-ui); [the root README](https://github.com/kimgranlund/affine-ui#readme) has the getting-started examples.
- Version __VERSION__, MIT.
