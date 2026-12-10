# @affine-ui/catalog

What a model or a generator reads about `@affine-ui/kit` (same version). It ships JSON and Markdown, one script and one type file, `jsx.d.ts`, and no other `.ts`: Node refuses a `.ts` under `node_modules` and a browser cannot import one (the type file is read by a type checker, never imported).

- `index.json`: a prompt-sized index of every component, pattern, block and shell: its tag, `use`, props (attribute, type, values, default), parts and one short example, and the files of its full entry and schema. Read this first.
- `entries/<tag>.json`: one element's whole catalog entry (`entries/ui-button.json`, `entries/pattern-dialog.json`), fetched on demand.
- `schemas/<tag>.schema.json`: a JSON Schema (draft 2020-12) of one component, block or shell: `{ tag, attributes, children }`, for constrained output or a tool's input schema. It covers attributes and part names; the validator reads the rest.
- `catalog.json` and `catalog.md`: the whole catalog; every `load` is a specifier of the kit or the tokens (`@affine-ui/kit/components/button/button.css`, `@affine-ui/tokens/geometry.css`).
- `a2ui.json`: the A2UI basic catalog mapped to Affine, with the icon names; `@affine-ui/kit/core/a2ui.js` reads it.
- `jsx.d.ts`: element types for JSX, generated from the manifests: every `ui-`, `block-` and `shell-` tag with its attributes, `prop:` and `on:` keys. Add `/// <reference types="@affine-ui/catalog/jsx.d.ts" />` (or `"types": ["@affine-ui/catalog/jsx.d.ts"]` in tsconfig) beside `jsx: "react-jsx"` and `jsxImportSource: "@affine-ui/kit"` (`react-jsxdev` works too), or `jsxFactory: "h"` with `h` imported from `@affine-ui/kit/core/jsx.js`. A tag that is not in a manifest is an error; a hyphenated attribute name is not checked (TypeScript exempts it). For React's own JSX, use `@affine-ui/kit/react.d.ts`.
- `bin/validate.mjs`: the validator as a module (`parse`, `validate`, `report`), pure ES for Node and a browser; the command is the same file.

```bash
npx affine-ui-validate page.html            # a document
npx affine-ui-validate --fragment snippet.html
cat page.html | npx affine-ui-validate -
```

It prints one `error` or `advice` line each and exits 0 with no error, 1 with an error, 2 if it could not run. It reads `catalog.json` beside it.

- It imports nothing of the kit: the peer dependency on `@affine-ui/kit` at the same version is optional, there so a project that has both keeps them in step.
