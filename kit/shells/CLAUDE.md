# kit/shells/

A shell is the frame of a page (the App Shell): a light-DOM element whose regions are the page's landmarks, such as a sidebar and the author's `<main>`. It is the highest kit layer: it uses components and patterns; nothing in the kit uses it.

```
registry.ts                         every shell
<id>/<id>.js                        the class: importing it registers nothing
<id>/<id>.define.js                 registers it, after the define files of what it uses and of its private components
<id>/<id>.css                       its look, in the cascade layer `kit`
<id>/<id>.manifest.ts               its contract, typed by LayerManifest (kit/manifest.ts)
<id>/components/registry.ts         its private components, if it has any
<id>/components/<c>/                one private component, tagged shell-<id>-<c> (shell-app-sidebar)
```

## Consume

- Read `<id>/<id>.manifest.ts` or its `### <tag>` in `kit/catalog.md`'s Shells section, which lists its private components (generated, D54): `use`, `status`, `regions` (which `data-part` children or private elements you write, and which are required), `uses`, `private`, `example`.
- Import `kit/shells/<id>/<id>.define.js` only: it defines what the shell uses and its private components.
- Link the CSS of what it uses, then of each private component, then `<id>/<id>.css`. A page under `demo/` that misses one fails `check`.
- A private component is written in the page's markup (`<shell-app-sidebar>`) but never imported: nothing outside `<id>/` may import `<id>/components/`.

## Author a shell

The rules are a block's (`kit/blocks/CLAUDE.md`, Author), with these differences:

1. The tag is `shell-<id>`; add the manifest to `registry.ts` with `defineShell`. Properties are `--shell-<id>-<role>`, private `--_shell-<id>-<role>`.
2. The class follows a component's rules: no `var(--`, no `px` above 2, no shadow root, no slot, no `define`. A shell's look is its stylesheet's.
3. A private component is `shell-<id>-<c>`, with properties `--shell-<id>-<c>-<role>`; its define file imports `define` from `../../../../core/element.js`. Its level may be `region`.
4. A shell's landmarks are the author's elements (`<main>`, `<nav>`): give the shell and its parts no role of their own unless the manifest says why.
5. Test it in `kit/test/shell-<id>.test.js` (in `kit/test/suite.js`), loading its own CSS. `--only shell-<id>` runs that file and the props and headless lines of the shell and its private components; `--only pages` adds the demo pages and the jig.
6. `npm run validate` reads inside a shell and its private components as inside a block (`kit/blocks/CLAUDE.md`).
7. A page that shows it is `demo/<name>.html` with its own module script: `check` loads every `demo/*.html` and fails on an error or a `ui-`, `block-` or `shell-` tag left undefined.

The App Shell's lengths are tokens in `tokens/layout/`. Docking is a clamp on the shell's first column against `--layout-dock-width`, not a media query and not a script: a media query cannot see F or a tier.
Inside the sidebar, `@container shell-app-sidebar (width < 8em)` tells the rail from the docked width, since 8F lies between the two at every F. Mark a label `data-rail="hide"` to hide it visually in the rail; keep an icon beside it.
A shell's test pins the shell's width: the stage's width decides docked or rail.
