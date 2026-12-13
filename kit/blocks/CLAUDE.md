# kit/blocks/

A block is a light-DOM element that composes components into one piece of a page; `registry.ts` lists them, among them `block-jig` (the jig's script) and `block-trigger` (the floating trigger, with its private `block-trigger-handle`). The page writes its regions as `data-part` children; the block wires them.

```
registry.ts                         every block
<id>/<id>.js                        the class: importing it registers nothing
<id>/<id>.define.js                 registers it, after the define files of what it uses and of its private components
<id>/<id>.css                       its look, in the cascade layer `kit`
<id>/<id>.manifest.ts               its contract, typed by LayerManifest (kit/manifest.ts)
<id>/components/registry.ts         its private components, if it has any
<id>/components/<c>/                one private component: a class, a define file, a CSS file and a manifest, as in kit/components
```

## Consume

- Read `<id>/<id>.manifest.ts` or its `### <tag>` in `kit/catalog.md`'s Blocks section (generated, D54): `use`, `avoid`, `status`, `regions` (the `data-part` children you write, and which are required), `uses`, `private`, `props`, `example`.
- Import `kit/blocks/<id>/<id>.define.js` only: it defines every component the block uses and its private components.
- Link the CSS of each component in `uses.components` and each pattern in `uses.patterns`, then each private component's CSS, then `<id>/<id>.css`. `check` fails a page under `demo/` that misses one or links the block's own first.
- Never import from `<id>/components/`: it is private. `check` fails a page under `demo`, `jig` or `kit/test` that does, by a script file, a module or classic script, or an `src`.

## Author a block

1. The tag is `block-<id>`. Make the four files and add the manifest to `registry.ts` (`defineBlock` from `kit/manifest.ts`). `status: "experimental"` (D52) and `use` are required, on a private component too; an `avoid` is a pattern's (`LayerAvoid`).
2. The define file is exactly, in this order: `// @ts-check`, `/** Registers <block-<id>>. */`, the import of `define` from `../../core/element.js`, one `import '../../components/<c>/<c>.define.js';` per `uses.components` entry in its order, one `import './components/<p>/<p>.define.js';` per `private` entry, the class import, `define('block-<id>', <Class>);`. A component's define file registers only its own tag; a block's brings what it uses.
3. `uses.components` and `private` equal the define files the block's define file bundles (esbuild, so a comment counts for nothing). A pattern whose `script` is bundled must be in `uses.patterns`.
4. CSS as a component's (`kit/CLAUDE.md`): all in `@layer kit`, every selector starting at the tag, no `px` above 2. Properties are `--block-<id>-<role>`, private `--_block-<id>-<role>`, in a `/* tokens */` block on the tag.
   When a rule must change a component's part, set the component's public custom property on its tag (`block-x > ui-y { --y-gap: … }`, a name its manifest lists), never a property under `ui-y > [data-part]`: `check` fails one (L1, with a counted list of the layout modes no property names), because a part's box is the component's own (`kit/CLAUDE.md`, Parts).
5. The class may read and print token values (the jig does), so `var(--` and lengths in its script are allowed; no shadow root, no slot, no `define` in the class.
6. A private component is tagged `block-<id>-<c>`, with properties `--block-<id>-<c>-<role>`. Its define file imports `define` from `../../../../core/element.js`. Its class follows a component's rules: no `var(--`, no `px` above 2. A second user means promoting it to `kit/components`.
7. Test it in `kit/test/block-<id>.test.js` (in `kit/test/suite.js`), loading its own CSS. `--only block-<id>` runs that file, its props, headless and keymap lines, and those of its private components. When a block hears a user's choice through a component's `beforechange`, test the choice whose value equals the current value, because `proposeChange` fires nothing when the value does not change.
8. A block in the top layer (a popover, as the trigger) is still measured by the headless and reach lines: give its examples `storage-key=""` or the like, so no state a test stored leaks into a case.
9. When a test's fixture is a table a page pattern also styles (an index), mark it as the pages do (`data-grid`), because the pattern's own rules (a cell's background) can override a block's rule that the plain fixture never meets.
10. A block that draws markup (D128) writes it with `h()` (`kit/core/jsx.js`), not a string, and puts it in `<id>/<id>.view.js`, named by `view` in its manifest: a module that imports only `core/jsx.js`, `core/signals.js` and `core/bind.js`, so it runs with no DOM, and exports `examples`, a non-empty list of `{ title, build: () => description }`, one per region it draws.
    `check` turns each into markup (`toMarkup`: a signal read once, `For` built, `prop:`, `on…` and `ref` skipped) and validates it as a fragment, and refuses `innerHTML`, `outerHTML =`, `insertAdjacentHTML`, `createContextualFragment` and `DOMParser` in the class and the view.
    The view stays out of the catalog; a shell has none.

`npm run validate` reads inside a block: its attributes against `props`, a `data-part` directly in it against `children`, its `rules`, each with a counter-example (none required, D55), and the components and patterns it holds.

`check` prints one line per block for the manifest, class, define file and stylesheet, one for `uses`, one for the tags its class writes, and one per private component.
