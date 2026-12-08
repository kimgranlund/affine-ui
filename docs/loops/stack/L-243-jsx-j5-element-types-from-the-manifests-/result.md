# L-243: JSX J5, element types from the manifests

Status: record.

Built: `jsxTypes(cat)` in `scripts/lib.mjs` writes `jsx.d.ts` into the catalog package (a row of `outputs()` through `packageRows` and `packageGenerated`, exported as `affine-ui-catalog/jsx`, in `files`). `typescript` 7.0.2 is a pinned devDependency (the `latest` tag, published 2026-07-08); only `scripts/check.mjs` runs it, as `node_modules/.bin/tsc`, and a check clause holds that neither built package.json names it.

## The file
- A script (no top-level import or export), so its `declare module 'affine-ui/core/jsx.js'` and `'affine-ui/jsx-runtime'` define modules. A module file would only augment them, and `declare global` is legal only in one. Shared types sit in a global `namespace AffineJsx`; `JSX` is global and again inside the jsx-runtime module.
- 59 tags (51 components, 7 blocks, 1 shell), in index order. Attribute keys by `propAttribute`, values by `propSchema`'s type (`Live<T>`; number is `number | \`${number}\``; enum its values); `prop:<name>` for every prop (`T | Signal<T>`); `on:<event>` and `on<Name>` for each manifest event, plus every `HTMLElementEventMap` key; the global attributes of the validator and the plan. A manifest prop that shares a name with a global replaces it (`Omit`).
- No index signature on a tag or on `on:`, so `<ui-selct>` and `on:submti` are errors. Native tags come from the HTML and SVG tag maps with an open bag. A page's own custom element needs its own `IntrinsicElements` entry (no pattern can exclude `ui-selct` and admit `my-card`).

## Proof (`npm run check`, packages section)
- `jsx.d.ts` has exactly the index's 59 tags; a copy with `ui-select` dropped fails the tag-set test.
- `tsc` over a temporary `node_modules` with both built packages, types reached by `"types": ["affine-ui-catalog/jsx"]`, `strict`, `skipLibCheck: false`, `moduleResolution: bundler`, both JSX modes. One good file per mode: 0 errors. Eight bad files, each exactly one error with its code and token: unknown prop (TS2322 nope), `variant="loud"`, `disabled="yes"`, `<ui-selct>` (TS2339), `prop:value={() => ...}`, `on:submti`, and in classic mode `<ui-selct>` and `h('ui-select', { nope: 1 })` (TS2769).
- Seven mutations, each red (the line is green only if every one is): a tag dropped, an enum widened to string, a boolean widened to string, an index signature on the tags, `on:${string}` opened, `h()` dropped, `./jsx` unexported.
- File-set rules: `jsx.d.ts` is allowed in the catalog and nothing else of `.ts` (fixtures: `other.d.ts`, `kit/jsx.d.ts`, `jsx.d.ts` in the runtime refused; a clean set with it accepted). It is in the sources' expected set; the "no .ts after install" line and the export-resolution line know it (`./jsx` resolves to it).
- `stack.mjs test L-243 --static`: 516 passes. `--only jsx`: 552 passes.

## Picks, not confirmed
- TypeScript 7.0.2 (native compiler) over 6.0.3.
- A script file rather than a module; `Fragment` declared as a function component, though it is a symbol at run time, since a type checker will not take a symbol as a fragment factory.
- `Signal<T>` declared structurally (`{ value, peek() }`), because signals.js ships no types.
- `form` only on `form-control` kinds, all globals optional, no `required` (the validator holds it).
- `on<Name>` only for event names of lowercase letters and digits; the runtime lowercases the rest of the name.
- No `bool:` keys (not in the plan).
- The types are reached with `types` or `/// <reference types>`; `exports["./jsx"]` is the string `./jsx.d.ts`.

## Found
- TypeScript exempts a hyphenated attribute name from the excess-property check: `<ui-select no-such-prop>` passes, so a mistyped kebab attribute is caught only by `h()` and by the validator. The unknown-prop fixture uses an unhyphenated name.
- Children are not typed (the validator holds them, J6).
- Outside the declared scope and not built: `packages/affine-ui-catalog/README.md` still says the package has "no `.ts`". Its text should say it ships one type file, `jsx.d.ts` (`affine-ui-catalog/jsx`), and how to reference it. The proposed text is in the scratchpad (`README.catalog.proposed.md`); add `jsx.d.ts` to `promised` in the "resolves through its exports" line when the README is changed.
- `npm install` removed `esbuild` from `node_modules`; `npm ci` restored it. The lockfile installs clean.
