# L-252 result: review fixes, L-208

Status: record.

Built, per finding of the review of L-217 to L-241 (at green-99):

1. **A fixture per schema id** (`scripts/check.mjs`, the schema line). The catalog holds no counter-example of `unknown-attribute` or `boolean-value`, so each of the five ids has a counter-example written in the check, which the real schema refuses and the schema with that rule taken out accepts: closed attributes, enum, number type, boolean type, `required`. A missing fixture is named in the FAIL ("no fixture holds ..."). Pick, not confirmed: the owner of each is the first component that has such a prop (`ui-button` boolean, `ui-input` number, `ui-radio` required).
2. **The index line** holds each item's props (attribute, type, values) and parts against the catalog entry's own `props` and `children`, not the index's derivation; fixtures: every type `string` with values dropped, every item's parts `['nonsense']`.
3. **`loader.test.js`**: "a define file is imported only after the tag's stylesheets have loaded". It holds the loader's `<link>`s out of the document (`head.append` replaced in the frame), waits 400 ms and asserts the define file is neither fetched nor defined, then lets the links in and asserts both.
4. **`a2ui.js`**: own-property lookups (`Object.hasOwn`) for values, icons and builders; a `null` or non-object option or tab is left out and said; a reference cycle (by id or object, also an object with no `component`) is left out where it comes round and said; a number field's `min`, `max`, `step` are written as given, a binding left out and said (the header says so). Pick, not confirmed: skip with a note, not refuse with an error (every other fault of the input is a note). Two tests added.
5. **Packaged `catalog.md` prose** (`packagedProse` in `lib.mjs`, applied in `catalogText` when packaged): `kit/core/x.js` is `affine-ui/core/x.js`, `tokens/fonts.css` and `tokens.palettes.css` likewise, `kit/catalog.json` is `catalog.json`, "GENERATED from `...manifest.ts`" names no path, two source folders are named in words. The check scans the whole prose, not the Load lines only; the one path left is `tokens/<group>/<file>`, the jig's data format, allowed by name. Fixture: a sample with four repo paths is found, and clean after `packagedProse`.

Proof, each red under its mutation, one at a time (`npm run check:static`, or `stack.mjs test L-252 --only loader,a2ui --webkit-owed`):
- `additionalProperties: true`, boolean untyped, number untyped, `required` dropped (`entrySchema`, `propSchema`): FAIL "affine-ui-catalog: each of the 59 installed schemas accepts every element ...".
- index prop types all `'string'`, index parts `['nonsense']` (`packageIndex`): FAIL "affine-ui-catalog: index.json is 51.4 KB ... and the props (attribute, type, values) and parts of its catalog entry ...".
- `packagedProse` returning its input: FAIL "affine-ui-catalog: each of the 157 `load` paths ... catalog.md names no repo path anywhere in its prose".
- loader `Promise.all(sheets)` as `Promise.resolve()`: FAIL in chromium, firefox and webkit "loader: a define file is imported only after the tag's stylesheets have loaded".
- a2ui binding skip removed, `bound` raw: FAIL in three engines "a2ui: a binding in a mapped property is left out and said ...".
- a2ui `v in p.values`, `icons[s] ??`, null items kept, cycle guard removed: FAIL in three engines "a2ui: a null option or tab, a reference cycle and an unlisted name are said, not thrown, and nothing reads a prototype member".

Green: `stack.mjs test L-252 --static` 515 passes; `--only loader,a2ui --webkit-owed` 623 passes (WebKit ran on these suite pages, and the mutations went red in it too).

Found: a `.claude/agents/reviewer.md: 37 of 60 lines` FAIL showed in the later mutation runs, from a file this layer does not touch (another session's edit). Not changed.
