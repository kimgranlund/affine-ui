# Schema stages 4 to 6: the plan

The planner's plan of 2026-11-23, condensed by the orchestrator. Stage 3 is L-013. The proposal the user approved ("Yes, build both") is not in the repo; its only records are `docs/STATE.md` "Next" item 3 and one line in `docs/loops/type-roles/result.md`. Work lands as layers (`scripts/stack.mjs`), in the order at the end. Questions Q22 to Q26 are in the register.

## Builds with no answer

**4a. One envelope shape, held by key.** Files: `kit/manifest.ts`, `scripts/check.mjs`.
- `kit/manifest.ts` gains `ENVELOPE = ['id', 'summary', 'status', 'use', 'avoid', 'a11y', 'example', 'examples', 'rules', 'counterExamples']`: wherever a manifest of any layer carries one of these, it has the component's shape. No field moves between types (the vocabulary's closure reads them where they are). `LayerManifest` redeclares `examples` with the optional `state` that `block-index` already writes.
- `check.mjs`: `PATTERN_KEYS`, `LAYER_KEYS`, `PRIVATE_KEYS`, and `layerSchemaProblems(m, layer)`: unknown keys, the shapes of the envelope's fields, a keymap row's shape and that its `says` is a line of `keys`.
- Proof: "every pattern, block, shell and private manifest holds only its type's keys, in their shapes", and fixtures that must fail (a pattern with `colour`, `behaviour` or `kinds`; a block with `status: 'beta'`; a keymap row that says no line; an example `state` of `'active'`; a counter-example with no `fix`; a private manifest with `regions`). The catalog files do not change.
- Not the builder's: any status value, any sentence, any new field on `PatternManifest`.

**6a. The route trial's task list and answer key.** Files: `docs/loops/route-trial/tasks.json`, `scripts/check.mjs`, `scripts/CLAUDE.md`.
- A task is `{ id, as: 'consumer' | 'author', task, expect: [path or 'kit/catalog.md#<heading>'] }`. Consumer tasks: one per option of `kit/choices.ts`, the answer from that option's `use`. Author tasks: one per Author section of the folder guides.
- Proof: "every task's answer names an existing file or heading, and each trial record has a row per task", with fixtures (a missing path, a missing heading, a duplicate id, a record with a task left out).
- Not the builder's: the task count, a pass bar (Q26). Each task's wording is a pick.

**5a. The index, with the catalog projected from it byte for byte.** Files: `scripts/lib.mjs`, `scripts/check.mjs`, `scripts/CLAUDE.md`.
- `indexFrom({ tokens, components, patterns, blocks, shells, private })` and `index()` return `{ items }` in cascade and registry order; an item is `{ key, layer, owner, id, name, summary, status, load: { css, define?, script? }, m }`. `catalog()` takes its components from it. A function, not a file (Q24's default).
- Proof: "the index lists every registry entry once, in registry order", derived a second time from the registries; fixtures (an entry dropped, a private component listed as public, a block whose tag clashes with a component's, a pattern keyed by a tag); `kit/catalog.json` and `kit/catalog.md` byte-identical.

**4c. A layer's keymap runs.** Files: `scripts/check.mjs`, the block manifests, `kit/test/conformance.js` if needed.
- The conformance runner takes every block, shell and private component with `a11y.keymap`; new rows prove existing `keys` lines word for word; nothing new becomes required; patterns are left out.
- Proof: the keymap, roles and focus lines for `block-index` (whose two rows nothing runs today) and every layer given rows, in three engines; red first by breaking a row's `expect`.
- Not the builder's: deciding that a `keys` line cannot be proved by a row; report each.

**5c. The site projected from the index.** Files: `scripts/lib.mjs`, `site/pages.mjs`, `scripts/site-check.mjs` (a fixture only).
- The entries in `pages.mjs` come from index items. `site-check.mjs` keeps deriving from the registries and never imports the index.
- Proof: `site/dist/site.html` byte-identical; a fixture where an index item carries a wrong summary makes `site-check` fail.

## Blocked on the register

- **5b. The catalog gains patterns, blocks and shells** (Q24): `PatternManifest` gains `status?`, `use?`, `avoid?`; `catalog.json` gains three allow-listed arrays; `catalog.md` three sections; the leak line extended.
- **4b. Rules and counter-examples on layers** (Q25; the content, Q23): `PatternManifest` gains `rules?` and `counterExamples?`; the validator recognises a pattern by `element.class` and looks inside blocks and shells.
- **4d. Fill and require the envelope** (Q22, Q23): status and `use` required on all three types.
- **6b, 6c. The trial, before and after** (Q26): fresh agents, one task each; each row records the files opened in order, the answer and whether it matches the key.
- **G. Guidance on `small`, `tiers`, `shell` and `grid`** (Q23): the sentences wait; `TokenGuide` already holds them.

## Kept out of every layer

Renaming `notes` to `behaviour` on the layers; replacing `level` with `kinds` (`level` is the container level, a separate term in `docs/vocabulary.json`, and a new kind is the user's).

## Order and risks

Order: 4a, 6a, 5a, then 4c and 5c; 5b, 4b, 4d, G, 6b and 6c as their questions are answered. Nearly all touch `scripts/check.mjs` or `scripts/lib.mjs`, so they run one after the other; a layer run beside another commits the other's half-built generated files.

Risks: no type checker runs, so a contract is only as good as its shape function and fixtures; 4a may find manifests already off their type, to report and not patch quietly; once the validator looks inside (4b) existing examples may fail; the conformance page has no layer define files or CSS today (4c); if `site-check` ever reads the index, 5c's check can no longer fail; the root `CLAUDE.md` is at 59 of 60 lines and `kit/CLAUDE.md` at 60; `kit/catalog.json` is a public export (5b).
