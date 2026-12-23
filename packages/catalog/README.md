# @affine-ui/catalog

**Start at [`@affine-ui/catalog/index.json`](https://cdn.jsdelivr.net/npm/@affine-ui/catalog@__VERSION__/index.json)**: every component, pattern, block and shell, when to use it, the files it loads, what it needs at run time, and a whole page that loads any of them with no bundler.

What a model or a generator reads about `@affine-ui/kit` (same version): a prompt-sized index, one JSON entry and one JSON Schema per component, block and shell, the whole catalog, an A2UI table, element types for JSX and the markup validator. It ships JSON and Markdown, one script and one type file, and no other `.ts`: Node refuses a `.ts` under `node_modules` and a browser cannot import one.

## Install

```bash
npm install -D @affine-ui/catalog
```

The peer dependency on `@affine-ui/kit` at the same version is optional: the validator imports nothing of the kit, and the peer is there so a project that has both keeps them in step. `index.json` also links the `registry.json` of `@affine-ui/tokens`, `@affine-ui/icons` and the kit, so an agent finds each package's own list from here.

## Quick start

Save the markup as `page.html`, then ask the validator:

```html
<ui-button variant="primary">Save</ui-button>
```

```bash
npx affine-ui-validate --fragment page.html
```

It prints one `error` or `advice` line for each finding, with the element, the rule and what is wrong, then `0 errors, 0 advice` for markup that passes, and exits 0 with no error, 1 with an error, 2 if it could not run. `--fragment` reports neither `within` nor `needs-name`: validate a whole page, without it, to see those two. A document on stdin works too: `cat page.html | npx affine-ui-validate --fragment -`.

For a script, `--json` prints one JSON object instead, with the same exit codes, here for a page whose button says `variant="loud"`:

```bash
npx affine-ui-validate --fragment --json page.html
```

```json
{
  "ok": false,
  "file": "page.html",
  "fragment": true,
  "catalog": "catalog.json",
  "errors": [
    { "id": "enum-value", "tag": "ui-button", "line": 1, "at": "line 1 <ui-button>", "message": "variant=\"loud\" is not one of default, primary, quiet, text", "fixes": [] }
  ],
  "advice": []
}
```

`ok` is true with no error; `fixes` holds `{ title, fix }` for each fix the catalog knows. Where it could not run it prints `{ "ok": false, "failed": "why" }` and exits 2. From JavaScript, `findings(validate(markup, catalog), catalog)` gives the same `errors` and `advice`.

## Which file for what

| File | It answers |
|---|---|
| `index.json` | Which elements are there, and what is each for? A prompt-sized list of every component, pattern, block and shell: its tag, `use`, props (attribute, type, values, default), parts, one short example, the files it loads (the loader's row, from `@affine-ui/kit`), what it needs at run time (`requires`) and the files of its full entry and schema; at its head `start`, the packages' `registries` and `page`, a whole page with no bundler. Read this first. |
| `entries/<tag>.json` | What is this element, whole? One catalog entry (`entries/ui-button.json`, `entries/pattern-dialog.json`), fetched on demand. |
| `schemas/<tag>.schema.json` | What may I write for this element? A JSON Schema (draft 2020-12) of one component, block or shell: `{ tag, attributes, children }`, for constrained output or a tool's input schema. It covers attributes and part names; the validator reads the rest. |
| `examples/<kind>.html` | What does a whole page of this kind look like? Whole pages that pass `affine-ui-validate` as a document, by kind: an app frame, a dashboard, a form, a report, a settings page. Each loads the kit from the CDN at this version, so its text works pasted as it is; `index.json` lists them under `examples` with `kind`, `title`, `file`, `cdn` and `uses` (the keys of the parts it uses). `cdn` is the source text to read, never a page that opens: jsDelivr serves an HTML file as plain text. |
| `catalog.json` | Everything, in one file. Its keys: `schema` and `version`; `kinds`, the kinds an element can have; `choices`, the questions that pick an element (each has `options`, a `when` and the tag to `use`); the token guidance, `type`, `color`, `geometry`, `motion` and `materials`; the elements, `components`, `patterns`, `blocks` and `shells`; `readBy`, which elements read each token; `phraseKeys`, the words a component says and their defaults; `corrections`, a wrong markup per tag and rule with its fix. Each element's `load` names the files that draw it, as specifiers of `@affine-ui/kit`, such as `@affine-ui/kit/components/button/button.css`. |
| `catalog.md` | The same catalog as one Markdown document, to put in a prompt. |
| `a2ui.json` | How does the A2UI basic catalog map to Affine, and which icon names exist? `@affine-ui/kit/core/a2ui.js` reads it. |
| `jsx.d.ts` | Are my JSX tags and props right? Element types for every `ui-`, `block-` and `shell-` tag with its attributes, `prop:` and `on:` keys. Add `/// <reference types="@affine-ui/catalog/jsx.d.ts" />` beside `jsx: "react-jsx"` and `jsxImportSource: "@affine-ui/kit"` (`react-jsxdev` works too), or `jsxFactory: "h"` with `h` imported from `@affine-ui/kit/core/jsx.js`. A tag that is not in a manifest is an error; a hyphenated attribute name is not checked, since TypeScript exempts it. For React's own JSX, use `@affine-ui/kit/react.d.ts`. |
| `bin/validate.mjs` | Is this markup valid? The validator as a module (`parse`, `validate`, `findings`, `report`), pure ES for Node and a browser, and the command `affine-ui-validate`, the same file. It reads `catalog.json` beside it. |
| `llms.txt` | Where do I start? The catalog's index first, then this package's main files and the other packages' `llms.txt`. |
| `CHANGELOG.md` | What changed in each version. |

## More

- Source, issues and the other packages: [the repository](https://github.com/kimgranlund/affine-ui); [the root README](https://github.com/kimgranlund/affine-ui#readme) has the getting-started examples and the route for coding agents.
- Version __VERSION__, MIT.
