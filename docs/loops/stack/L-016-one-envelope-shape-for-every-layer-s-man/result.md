# L-016: result

Status: record.

Step 4a of `docs/loops/schema-stages/plan.md`: one envelope shape, held by key. Files changed: `kit/manifest.ts`, `scripts/check.mjs`. No manifest, no generated file and nothing under `docs/` other than this file changed.

## What is held

- `kit/manifest.ts` exports `ENVELOPE = ['id', 'summary', 'status', 'use', 'avoid', 'a11y', 'example', 'examples', 'rules', 'counterExamples']`, with the comment that wherever a manifest of any layer carries one of these, it has the component's shape. No field moved between `ComponentManifest`, `PatternManifest` and `LayerManifest`. `LayerManifest` omits `examples` from `ComponentManifest` and redeclares it as `{ title; markup; state?: 'hover' | 'focus-visible' }[]`. `PrivateManifest` inherits that.
- `scripts/check.mjs`, in the schema section:
  - `PATTERN_KEYS` holds the 15 fields of `PatternManifest`.
  - `LAYER_KEYS` is `NEW_KEYS` (the component's fields) plus `notes`, `level`, `regions`, `uses` and `private`.
  - `PRIVATE_KEYS` is `LAYER_KEYS` without `regions`, `uses` and `private`.
  - `layerSchemaProblems(m, layer)` checks for unknown keys and checks the shape of each envelope field where it is present. Each keymap row must have the KeyRow shape, and its `says` must be a line of `keys`.
- The KeyRow shape and its `says` test moved out of `a11yProblems` into a shared `keymapRowProblems(a)`, with the same messages. The component schema line and its fixture line stay green.
- Two new lines:
  - "schema: every pattern, block, shell and private manifest holds only its type's keys, in their shapes": 23 patterns, 5 blocks, 1 shell and 2 private manifests, all passing.
  - "schema: the layer-manifest rules catch each fault in their fixtures": four clean fixtures (a pattern, a block with a keymap and a counter-example, a shell and a private component) and the eight faults the plan names.

## Manifests found off their type (reported, not patched)

- **`state` on an example.** `block-index`, `block-trigger`, `block-nav-menu` and the private `block-trigger-handle` write `state` on an example. The brief named only `block-index`. `LayerManifest` did not allow `state` before this layer; the redeclaration now covers all four.
- **No `examples` field.** `block-jig` (`kit/blocks/jig/jig.manifest.ts`) and the private `shell-app-sidebar` (`kit/shells/app/components/sidebar/sidebar.manifest.ts`) have none. The type requires it, as `ComponentManifest` always has and the redeclaration keeps. The new line checks shapes only where a field is present, so it does not catch these two, and no type checker runs. Left as found: the fix is either to write `examples: []` in both or to make the field optional. That choice is not this layer's.
- **Nothing else.** No other envelope field on a layer manifest is off its shape, and no layer manifest has a key its type lacks.

## Picks (not confirmed)

- **Fields shape-checked:** all ten of `ENVELOPE`.
  - `id`, `summary` and `use` must be non-empty text where present.
  - `avoid` must be `{ when, instead, why }` with no lookup in `kit/choices.ts`.
  - `rules` and `counterExamples` are checked for shape only. There is no lookup of validator rule ids and no rule that a counter-example must trip each rule. `counterExamples: []` passes, as `block-command` and `block-nav-menu` write it.
- **A pattern's `a11y`** is held to `{ role, name, keys }`, since `PatternManifest` types it so. An `apgPattern`, `tabStops` or `keymap` on a pattern is an unknown key.
- **A block, shell or private `a11y`** may carry `apgPattern`, `tabStops` and `keymap`, each shape-checked. Nothing requires them, and no rule says every line of `keys` needs a row: that waits on 4c.
- **Messages:** an unknown key reads "the unknown key K: kit/manifest.ts <Type> has no such field". Two hints are added: `behaviour` on a pattern ("a pattern keeps notes"), and `regions`, `uses` or `private` on a private component.

## Red proofs

- Each rule branch was disabled in a temporary copy of `check.mjs` inside `scripts/`, deleted after the run, and the static check run once per branch. The layer-fixture line failed each time, naming its fault with "got no problem":
  - `colour`, `behaviour` and `kinds`: the key added to `PATTERN_KEYS`.
  - `status: 'beta'`: the status test off.
  - A keymap row that says no line: the `says` test off. The component fixture line failed with it.
  - An example `state` of `'active'`: the state test off.
  - A counter-example with no `fix`: `fix` dropped from the list.
  - A private manifest with `regions`: `regions` kept in `PRIVATE_KEYS`.
- **A real manifest:** `colour: 'x'` was added to `kit/patterns/kbd/kbd.manifest.ts`. The static check failed with "pattern kbd: the unknown key colour: kit/manifest.ts PatternManifest has no such field". The line was then removed, and `git diff -- kit/patterns` is empty.
- **Generated files:** after `npm run build`, `git diff --stat -- kit/catalog.json kit/catalog.md site/dist demo/dist jig/dist` is empty, as it was before the edits.

## Not verified

- No type checker runs, so `ENVELOPE` and the redeclared `examples` are held only through `layerSchemaProblems` and its fixtures. The function does not read the type.
- Nothing checks that `PATTERN_KEYS`, `LAYER_KEYS` and `PRIVATE_KEYS` are equal to the type bodies in `kit/manifest.ts`. A field added to a type without being added to its list fails the new line on the first manifest that uses it. A field dropped from a type but left in its list goes unseen.
- The ten field names are written twice: once in `ENVELOPE` and once in the function's branches. The line prints `ENVELOPE` but does not iterate it.

## For the orchestrator

A sentence for `scripts/CLAUDE.md`, item 3 (**schema**): "every pattern, block, shell and private manifest holds only its type's keys (PATTERN_KEYS, LAYER_KEYS, PRIVATE_KEYS), and each field of `ENVELOPE` it carries has the component's shape".
