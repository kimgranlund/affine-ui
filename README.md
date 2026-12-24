# Affine UI

Affine UI is web components and design tokens where every length derives from the font size, with no build step.

A person writes the markup, or a CMS does, or an agent: each `ui-*` element is plain HTML in the light DOM, styled by one CSS file, and a validator checks the result against the same manifests the components are built from.

See it live: [the site](https://kimgranlund.github.io/affine-ui/) (⌘K or Ctrl+K finds any page) and [every demo, example and prototype](https://kimgranlund.github.io/affine-ui/pages/).

```bash
npm install @affine-ui/kit @affine-ui/catalog   # the kit brings @affine-ui/tokens
```

`@affine-ui/tokens`, `@affine-ui/icons`, `@affine-ui/kit`, `@affine-ui/catalog` and `@affine-ui/compose` are on npm at 0.51.0 and jsDelivr serves them. To work on Affine itself, clone it:

```bash
git clone https://github.com/kimgranlund/affine-ui && cd affine-ui
npm ci
npm run build      # writes the packages to dist/packages/<name>
npm run serve      # then open http://127.0.0.1:8080/examples/plain-html/
```

## For coding agents

This section is for using the kit. `AGENTS.md` is for changing Affine itself; you do not need it to write markup.

Start at `@affine-ui/catalog/index.json` (`https://cdn.jsdelivr.net/npm/@affine-ui/catalog@0.51.0/index.json`): every component, pattern, block and shell with its `use`, props, parts and example; also the files each loads (`load`), what it needs at run time (`requires`), the registries of the packages, and `page`, a whole page that loads any part through the loader with no bundler (`examples/plain-html/loader.html`, with the CDN's addresses); and `examples`, whole pages by kind that pass the validator, each the source text to read or paste: `examples/pages/app.html`, `examples/pages/dashboard.html`, `examples/pages/form.html`, `examples/pages/report.html`, `examples/pages/settings.html`.

1. Load it: a page needs no install. Copy `page` from `index.json` (or `https://cdn.jsdelivr.net/npm/@affine-ui/catalog@0.51.0/examples/form.html`, a whole page): its import map and links read `https://cdn.jsdelivr.net/npm/@affine-ui/kit@0.51.0/` and `https://cdn.jsdelivr.net/npm/@affine-ui/tokens@0.51.0/`, and each package's `llms.txt` there says where to start. With a bundler, `npm install @affine-ui/kit @affine-ui/catalog` (the kit brings `@affine-ui/tokens`). To work on Affine itself, clone the repository, run `npm ci` and `npm run build`: it writes the packages to `dist/packages/`.
2. Find the part: [kit/choices.ts](kit/choices.ts) answers "which element for this job" (with the npm package, the `choices` key of the catalog's `catalog.json`); the registries list every element (with the npm package, `index.json`): [components](kit/components/registry.ts), [patterns](kit/patterns/registry.ts), [blocks](kit/blocks/registry.ts), [shells](kit/shells/registry.ts).
3. Read its manifest. With the npm package, `entries/<tag>.json` in `@affine-ui/catalog` is the whole entry of one element (`entries/ui-button.json`), found through `index.json`. In a clone, `kit/components/<id>/<id>.manifest.ts` (`<id>` is the tag without `ui-`) holds the same: props, parts, states, accessibility and `avoid`, whose `instead` names the element to use; the shape is [kit/manifest.ts](kit/manifest.ts), and how to use a component is [kit/CONTEXT.md](kit/CONTEXT.md). The `.ts` files are for one working on Affine itself.
4. Generate UI as data: `@affine-ui/catalog` holds `index.json` (prompt-sized, read it first), `entries/<tag>.json` (one element), `schemas/<tag>.schema.json` (one JSON Schema per component, block and shell), `catalog.json` and `catalog.md` (the whole catalog, with its `choices` and the token guidance), and `a2ui.json`, an A2UI table that `@affine-ui/kit/core/a2ui.js` turns into markup. They are generated, so they are in the built package and not in git ([the catalog package](packages/catalog/README.md), [the kit package](packages/kit/README.md), [the tokens package](packages/tokens/README.md), [the icons package](packages/icons/README.md)).
5. Check what you wrote: in a project run `npm install -D @affine-ui/catalog`, then `npx affine-ui-validate --fragment page.html`; without the install, `npx -p @affine-ui/catalog affine-ui-validate --fragment page.html` fetches it. From a clone run `npm run validate -- --fragment examples/agent/page.html`. It prints one line per finding with the element, the rule and what is wrong, or with `--json` one object to parse (from a clone, `node scripts/validate.mjs --fragment --json page.html`), and exits 0 with no error, 1 with an error, 2 if it could not run (the source is [scripts/validate.mjs](scripts/validate.mjs)). `--fragment` reports neither `within` nor `needs-name`: validate a whole page, without it, to see those two.
6. Design by lines: `npx -p @affine-ui/compose affine-ui-compose describe` lists the commands of Compose, the command kernel; `npx -p @affine-ui/compose affine-ui-compose design.json mcp` serves a design file to an agent over MCP, four tools (describe, read, plan, edit), each edit checked by the validator ([the compose package](packages/compose/README.md)).
7. Make a theme from a JSON file: `npx --yes -p @affine-ui/tokens affine-ui-theme design.json --id mine > mine.css`, or `themeCss(design)` from `@affine-ui/tokens/theme.js`; [the tokens package](packages/tokens/README.md) lists the keys (font size, colours, spacing, curvature and every constant).

Rules, each checkable by the validator unless it says it is a judgement:

- Use only tags the catalog lists (`unknown-tag`).
- Use only the attributes and values a manifest lists (`unknown-attribute`, `enum-value`, `boolean-value`).
- Put each part where the manifest says: its parent, its count and its order (`within`, `accepts`, `count`).
- Name every control: wrap it in `ui-field` with a `label`, or give it an `aria-label` (`field-needs-label`, `needs-name`).
- Put no native `input`, `select`, `textarea` or `button` inside a kit element (`native-control`).
- Pick the element by [kit/choices.ts](kit/choices.ts), not by habit: a judgement, the validator cannot tell.
- Read a length from a token (`--control-height`, `--control-margin`), never a literal: a judgement; see [tokens/CONTEXT.md](tokens/CONTEXT.md).

Without a clone, fetch any committed file at `https://raw.githubusercontent.com/kimgranlund/affine-ui/main/<path>`. The raw route serves only files in git. `kit/catalog.md`, `kit/catalog.json` and the token CSS are generated by `npm run build` and are not in git; the CDN serves the built package at `https://cdn.jsdelivr.net/npm/@affine-ui/catalog@0.51.0/index.json` and `https://cdn.jsdelivr.net/npm/@affine-ui/catalog@0.51.0/catalog.md`.

Background for a model: [docs/model.md](docs/model.md) (the geometry), [tokens/registry.ts](tokens/registry.ts) (every token group), [llms.txt](llms.txt) (this section, as a file).

## Getting started

Each way in has a folder under [examples/](examples/), and `npm run check` holds each file shown here equal to its block, builds it and runs it. The commands run in your own project after `npm install`; a clone has no install, so a second line points at the built packages in `dist/packages/`.

### Plain HTML, no build

Pick this for a static page or a CMS template. A page imports each element's define file through an import map and links its stylesheets.

<!-- file: examples/plain-html/index.html cdn -->
```html
<!doctype html>
<html lang="en" data-affine-theme="affine">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Affine UI, plain HTML</title>
  <script type="importmap">
    { "imports": { "@affine-ui/kit/": "https://cdn.jsdelivr.net/npm/@affine-ui/kit@0.51.0/" } }
  </script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@0.51.0/reset.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@0.51.0/geometry.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@0.51.0/color.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@0.51.0/themes/affine.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/kit@0.51.0/components/button/button.css">
  <script type="module">
    import '@affine-ui/kit/components/button/button.define.js';
  </script>
</head>
<body>
  <ui-button variant="primary">Save</ui-button>
</body>
</html>
```

`examples/plain-html/index.html` is the same page with the built package in place of the CDN: from a clone run `npm run serve` and open `/examples/plain-html/`. Serve a page; a `file://` page cannot load modules.

You see a primary button reading "Save", 30px tall at 14px text.

One link per component is the long form. The loader is the short one: it links each tag's stylesheets and imports its define file the first time the tag appears, and, with `{ patterns: true }`, links each pattern's stylesheet the first time its selector matches; without it, a page's own `table.table` or `div.alert` keeps its own look.

```html
<script type="module">
  import { startLoader } from '@affine-ui/kit/core/loader.js';
  import table from '@affine-ui/kit/core/loader.data.js';
  startLoader(table, { patterns: true });
</script>
```

### A bundler

Pick this when the page already has a build. The same imports, resolved by esbuild or Vite through the package's `exports`.

```bash
# in your project, in the folder that holds main.js
npm install @affine-ui/kit
npx esbuild main.js --bundle --outdir=dist

# from a clone, in examples/bundler: no install, the built packages by alias
npx esbuild main.js --bundle --outdir=dist --alias:@affine-ui/tokens=../../dist/packages/tokens --alias:@affine-ui/kit=../../dist/packages/kit
```

<!-- file: examples/bundler/main.js -->
```js
import '@affine-ui/tokens/reset.css';
import '@affine-ui/tokens/geometry.css';
import '@affine-ui/tokens/color.css';
import '@affine-ui/kit/components/button/button.css';
import '@affine-ui/kit/components/button/button.define.js';
```

`examples/bundler/index.html` links the two `dist/` files; Vite and Rollup are below.

You see `dist/main.js` and `dist/main.css`, and `<ui-button variant="primary">Save</ui-button>` drawn as above.

### An agent

Pick this when a model writes the markup. It reads the catalog, writes markup, and the validator answers.

```bash
# in a project that has run: npm install -D @affine-ui/catalog
npx affine-ui-validate --fragment examples/agent/broken.html

# from a clone
npm run validate -- --fragment examples/agent/broken.html
```

<!-- file: examples/agent/broken.html -->
```html
<ui-button varient="primary">Save</ui-button>
<ui-selct></ui-selct>
```

<!-- run: examples/agent/broken.html -->
```text
error  unknown-attribute  line 1 <ui-button>: varient is not a prop of ui-button and not a global attribute
error  unknown-tag  line 2 <ui-selct>: ui-selct is not a kit component
2 errors, 0 advice
(as a fragment, catalog.json)
```

The command exits 1; from a clone its last line names `kit/catalog.json`. `examples/agent/page.html` is the same page written correctly and exits 0.

You see the two errors above, naming the element, the rule and what is wrong.

### Theming

Pick this to change how the kit looks. Every length derives from the font size of its scope and every colour from a step of a scale, so a page changes an input and the rest follows.

<!-- file: examples/theming/index.html cdn -->
```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Affine UI, tokens</title>
  <script type="importmap">
    { "imports": { "@affine-ui/kit/": "https://cdn.jsdelivr.net/npm/@affine-ui/kit@0.51.0/" } }
  </script>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@0.51.0/reset.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@0.51.0/geometry.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/tokens@0.51.0/color.css">
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@affine-ui/kit@0.51.0/components/button/button.css">
  <style>
    :root {
      --color-accent-9: light-dark(#e5484d, #ff6369);
      --radius-offset: -3px;
      --control-border: 2px;
    }
  </style>
  <script type="module">
    import '@affine-ui/kit/components/button/button.define.js';
  </script>
</head>
<body>
  <ui-button variant="primary">Save</ui-button>
  <section class="scope" style="font-size: 18px">
    <ui-button variant="primary">Save, in a larger scope</ui-button>
  </section>
</body>
</html>
```

The three overrides are an accent step, the corner radius and the border width of bordered controls. A `scope` with a font size resizes every length inside it. A theme is a named set of such inputs: link `https://cdn.jsdelivr.net/npm/@affine-ui/tokens@0.51.0/themes/mauve-violet.css` after the token files and put `data-affine-theme="mauve-violet"` on `<html>`, as `examples/theming/theme.html` does. A theme goes on the root only, and it wins over a page's own step overrides.

You see a red primary button with rounder corners, then a larger one in the scope.

### JSX

Pick this when the page has its own build and you want typed elements.

<!-- file: examples/jsx/app.tsx -->
```tsx
import { mount } from '@affine-ui/kit/core/jsx.js';
import '@affine-ui/kit/components/button/button.define.js';
import '@affine-ui/kit/components/field/field.define.js';
import '@affine-ui/kit/components/input/input.define.js';

const view = (
  <form>
    <ui-field label="Email">
      <ui-input type="email" name="email" />
    </ui-field>
    <ui-button variant="primary" type="submit" on:click={() => console.log('saved')}>
      Save
    </ui-button>
  </form>
);

mount(view, document.body);
```

`examples/jsx/tsconfig.json` sets `jsxImportSource` to `@affine-ui/kit` and `types` to `@affine-ui/catalog/jsx.d.ts`. A `.tsx` cannot import a stylesheet under it, so `examples/jsx/styles.css` imports the token files and the stylesheet of each tag the file uses.

Bundle both with esbuild's `--jsx=automatic --jsx-import-source=@affine-ui/kit`, then serve the folder with any static server (a module page does not load from a file) and open `examples/jsx/index.html` there, which links `dist/app.js` and `dist/styles.css`. A prop is an attribute, `prop:` sets a property and `on:` listens to an event.

```bash
# in your project: npm install @affine-ui/kit @affine-ui/catalog, then in the folder that holds app.tsx
npx esbuild app.tsx styles.css --bundle --outdir=dist --jsx=automatic --jsx-import-source=@affine-ui/kit

# from a clone, in examples/jsx: no install, so no types either
npx esbuild app.tsx styles.css --bundle --outdir=dist --jsx=automatic --jsx-import-source=@affine-ui/kit --alias:@affine-ui/tokens=../../dist/packages/tokens --alias:@affine-ui/kit=../../dist/packages/kit
```

You see a labelled email field and a primary button, the field and the button 30px tall at 14px text; `tsc` reports a misspelt tag or an attribute value a manifest does not list.

### Frameworks and tools

Pick one when the page already has a framework or a bundler. Each is a folder under [examples/](examples/) that `npm run check` builds in a scratch project holding the built packages and loads in three engines. In your project, `npm install @affine-ui/kit` and the framework or tool, then run the command named. Nothing in the kit changes for a framework: the define files register the elements, and the framework's own custom-element rules apply.

**React 19** sets a property when the element has one (`value`) and an attribute when it has not, and `onChange` hears the element's `change`. `examples/react/affine.js` imports the stylesheets and define files, `examples/react/main.jsx` mounts it in `examples/react/index.html`, `examples/react/vite.config.mjs` turns on the JSX runtime, and `npx vite build` builds it.
<!-- file: examples/react/App.jsx -->
```jsx
import { useState } from 'react';

export default function App() {
  const [name, setName] = useState('Ada');
  return (
    <>
      <ui-field label="Name">
        <ui-input value={name} onChange={(e) => setName(e.target.value)} />
      </ui-field>
      <ui-button variant="primary" onClick={() => setName('Ada')}>Reset</ui-button>
      <output>Hello, {name}</output>
    </>
  );
}
```

**Vue 3** needs `isCustomElement` for `ui-` tags in `examples/vue/vite.config.mjs` (else it looks for a component), and `.prop` writes a property: `:value.prop`. `examples/vue/affine.js`, `examples/vue/main.js` and `examples/vue/index.html` sit beside it; build with `npx vite build`.
<!-- file: examples/vue/App.vue -->
```vue
<script setup>
import { ref } from 'vue';

const name = ref('Ada');
</script>

<template>
  <ui-field label="Name">
    <ui-input :value.prop="name" @change="name = $event.target.value" />
  </ui-field>
  <ui-button variant="primary" @click="name = 'Ada'">Reset</ui-button>
  <output>Hello, {{ name }}</output>
</template>
```

**Svelte 5** has no `bind:value` on a custom element, so it is `value` and `onchange`; the compiler's accessibility warnings for a custom element are switched off by a comment on the line. `examples/svelte/vite.config.mjs`, `examples/svelte/affine.js`, `examples/svelte/main.js` and `examples/svelte/index.html` sit beside it; `npx vite build`.
<!-- file: examples/svelte/App.svelte -->
```svelte
<script>
  let name = $state('Ada');
</script>

<ui-field label="Name">
  <ui-input value={name} onchange={(e) => (name = e.target.value)}></ui-input>
</ui-field>
<!-- svelte-ignore a11y_no_static_element_interactions, a11y_click_events_have_key_events: ui-button is a button already -->
<ui-button variant="primary" onclick={() => (name = 'Ada')}>Reset</ui-button>
<output>Hello, {name}</output>
```

**Astro** writes the markup into the page's HTML at build time, and the stylesheets are linked, so the page is laid out before any script: the check blocks scripts and then holds that the upgrade moves no box. Only the define files are a client script. `examples/astro/src/affine.css` is the stylesheet list, `examples/astro/astro.config.mjs` is empty; `npx astro build`.
<!-- file: examples/astro/src/pages/index.astro -->
```astro
---
import '../affine.css';
---
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Affine UI, Astro</title>
  </head>
  <body>
    <ui-field label="Name">
      <ui-input value="Ada"></ui-input>
    </ui-field>
    <ui-button variant="primary">Save</ui-button>
    <script>
      import '@affine-ui/kit/components/button/button.define.js';
      import '@affine-ui/kit/components/field/field.define.js';
      import '@affine-ui/kit/components/input/input.define.js';
    </script>
  </body>
</html>
```

**Vite** needs no plugin: `examples/vite/main.js` is the bundler's `main.js` and `npx vite build` writes `dist/`.
<!-- file: examples/vite/index.html -->
```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Affine UI, Vite</title>
</head>
<body>
  <ui-button variant="primary">Save</ui-button>
  <script type="module" src="/main.js"></script>
</body>
</html>
```

**Rollup**, not webpack: the kit is ES modules with an `exports` map and a `sideEffects` list, which Rollup reads with one resolver plugin, and a stylesheet import needs one plugin; webpack needs a loader pair for it. `examples/rollup/main.js` is the bundler's, `examples/rollup/index.html` links `dist/main.css` and `dist/main.js`; `npx rollup -c`.
<!-- file: examples/rollup/rollup.config.mjs -->
```js
import { nodeResolve } from '@rollup/plugin-node-resolve';
import css from 'rollup-plugin-import-css';

export default {
  input: 'main.js',
  output: { dir: 'dist', format: 'es' },
  plugins: [nodeResolve(), css({ output: 'main.css' })],
};
```

**Vitest** runs the test in the browser, in each engine the config lists, so a component is measured as drawn: `examples/vitest/vitest.config.mjs` names the browsers and `examples/vitest/affine.js` as a setup file; `npx vitest run`.
<!-- file: examples/vitest/input.test.js -->
```js
import { expect, test } from 'vitest';
import { userEvent } from 'vitest/browser';

test('an input commits what is typed, at control height', async () => {
  document.body.style.fontSize = '14px';
  document.body.innerHTML = '<ui-field label="Name"><ui-input></ui-input></ui-field>';
  const input = document.querySelector('ui-input');
  const committed = [];
  input.addEventListener('change', () => committed.push(input.value));
  expect(input.value).toBe('');
  await userEvent.type(input.querySelector('[data-part="text"]'), 'Grace{Enter}');
  expect(committed).toEqual(['Grace']);
  expect(input.getBoundingClientRect().height).toBe(30);
});
```

## Theming

Tokens are in [tokens/](tokens/): constants and derived tokens, one folder per group, and `themes/`, the named sets of inputs. [tokens/CONTEXT.md](tokens/CONTEXT.md) says how a page uses them, how to remap a colour step and how a theme is built. The geometry, S = 2F − 8 and H = 4F − 26 for a font size F, is in [docs/model.md](docs/model.md). A JSON file of a font size, colours, spacing and curvature becomes a theme's CSS with `affine-ui-theme` ([packages/tokens/README.md](packages/tokens/README.md)). A jig tunes the constants against the kit and gives a change set the same command takes: `npm run serve`, then `/jig/dist/jig.html`.

## Reference

- [kit/CONTEXT.md](kit/CONTEXT.md): using and writing a component, a pattern, a block, a shell.
- [kit/choices.ts](kit/choices.ts): which element for which job.
- [tokens/registry.ts](tokens/registry.ts): every token group.
- [packages/tokens/README.md](packages/tokens/README.md), [packages/icons/README.md](packages/icons/README.md), [packages/kit/README.md](packages/kit/README.md), [packages/catalog/README.md](packages/catalog/README.md) and [packages/compose/README.md](packages/compose/README.md): the packages.
- [docs/decisions.md](docs/decisions.md): why it is as it is. [docs/STATE.md](docs/STATE.md): where work stands.
- The catalog (`kit/catalog.md`), the component pages and the demo are generated: `npm run build`, then `npm run serve` serves the site at `/` and the demo at `/demo/`.
- Working on Affine itself with a coding agent: start from [AGENTS.md](AGENTS.md); Claude Code loads it through [CLAUDE.md](CLAUDE.md).

## Browser support

Controls need Firefox 136, Chrome 125 or Safari 17.5. Anything that pops up (menus, popovers, tooltips, lists) needs Chrome 129, Firefox 147 or Safari 26. `ui-icon` loads icon files from jsDelivr at run time unless a page registers them; a page whose policy allows no such fetch can take them from `@affine-ui/icons` as modules (its README).

The keyboard behaviour is headless: with every kit stylesheet off (the tokens still loaded), each component's keymap rows give the same values, focus moves and open states as with them, in all three engines, except `ui-list`, whose scrolling needs its CSS. The check line is "keys follow its keymap with no component stylesheet" (`scripts/check/browser.mjs`); it proves keys, not looks, roles or focus outlines.

## Changelog

[site/news.mjs](site/news.mjs) lists each version and what changed.

## Credits

The signals kernel is from the design plugin's ui-frameworks kit. Icons are [Phosphor](https://phosphoricons.com) (MIT); `@affine-ui/icons` ships their path data with Phosphor's notice after ours in its `LICENSE`. The colour scales are the Radix Colors, remade in HCT.

## License

MIT, Copyright (c) 2026 Kim Granlund. See [LICENSE](LICENSE).
