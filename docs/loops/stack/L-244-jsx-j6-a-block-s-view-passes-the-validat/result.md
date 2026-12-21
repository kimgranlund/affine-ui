# L-244: JSX J6: a block's view passes the validator

Status: record.

Built: step J6 of `docs/loops/jsx-core/plan.md`, under D125 and D128.

## What it is

- `kit/manifest.ts`: `LayerManifest` gains `view?: string`, the file `<name>.view.js` beside the manifest; `PrivateManifest` omits it. Like `file` and `class` it never reaches `kit/catalog.json`.
- `scripts/lib.mjs`: `toMarkup(description)` (no DOM, on bind.js's `attributeText`, `isLive` and `read`) and `viewProblems(m, files, load, cat, check)`. `toMarkup` reads a signal or a function once, builds `For` (the row gets a signal for its index), calls a component function, skips `prop:`, `on…`, `on:` and `ref`, writes `bool:x` as `x=""` when truthy, escapes text and attributes. `viewProblems` holds: the name is `<x>.view.js` and the file exists; its static imports are only `../../core/jsx.js`, `signals.js` and `bind.js`, and no `import()`; neither the class nor the view mentions `innerHTML`, `outerHTML =`, `insertAdjacentHTML`, `createContextualFragment` or `DOMParser` (comments stripped first); it loads in Node and exports `examples`, a non-empty list of `{ title, build }` with distinct titles; each `build()` goes through `toMarkup` and `validate(..., { fragment: true })` with no error.
- `scripts/check.mjs`: `view` is a key of `LAYER_KEYS` and not of `PRIVATE_KEYS`; a shell with a view is a schema problem; `view` joins the catalog's banned keys (with a fixture). One new line, "blocks: a block's view ...", runs `viewProblems` on every real block (none has a view yet, so 0 of 7) and on 23 view fixtures, 6 `toMarkup` fixtures and 2 schema fixtures.
- `kit/blocks/CLAUDE.md` (author step 10) and `scripts/CLAUDE.md` (one clause on the schema line, two other clauses trimmed to stay under 70 words).

For J7 to J9: a view file is `kit/blocks/jig/jig.view.js` with `export const examples = [{ title, build }]`, and the manifest names it with `view: "jig.view.js"`. Its view functions are exported beside `examples`; `examples` call them with plain values.

## Picks, not confirmed

- A view is a block's only (a shell or a private component with `view` is a schema error). The plan says "block".
- `innerHTML` is refused on any mention (a read too); `outerHTML` only as an assignment, since reading it writes nothing.
- The import rule reads the text of static `import` and `export ... from` lines, with line comments that start a line and block comments removed; `import()` is refused outright.
- `view` must be `<name>.view.js` with no folder.
- Example titles must be distinct.
- A `Node` in a description cannot be written without a DOM and fails the example.

## Proof

Each rule has a fixture that goes red when its code is removed: the import list, the `import()` test, the markup-from-string pattern (a weaker pattern misses `DOMParser`), the validator call, the empty `examples`, the duplicate titles, the missing file, the shell key, the catalog's banned `view`, and `toMarkup`'s escaping, aria and `prop:` rules (mutations run by hand on the files, then restored; list in the report).

## Left

- No block has a view, so the line over real blocks bites only from J7 on.
- The import scan is text, not a parser: a specifier built in a template string is not read (an `import()` of any kind is refused, so it cannot reach a module that way).
- The view is not shown on the site or in the catalog.
