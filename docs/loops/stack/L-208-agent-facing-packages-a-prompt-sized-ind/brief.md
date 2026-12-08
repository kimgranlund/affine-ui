# L-208: Agent-facing packages: a prompt-sized index, JSON Schemas, the validator as a module, a loader, an A2UI adapter

Status: record.

Asked, in these words: "Yes, queue it"

Scope: `kit/core/loader.js`, `kit/core/a2ui.js`, `kit/a2ui.ts`, `scripts/build.mjs`, `scripts/lib.mjs`, `scripts/validate.mjs`, `scripts/check.mjs`, `scripts/CLAUDE.md`, `kit/CLAUDE.md`, `README.md`, `package.json`, `packages`, `kit/test/loader.test.js`, `kit/test/a2ui.test.js`, `kit/test/suite.js`, `kit/test/index.html`.

## What to build (after L-207 lands; its scope overlaps)

The user's "Yes, queue it" (2026-12-08), to the orchestrator's answer on what a coding agent or a runtime generative UI system (A2UI or plain DOM) needs from the packages.

1. **A prompt-sized index.** The build writes, into the catalog package, an index of every tag (components, patterns, blocks, shells): the tag, its one-line `use`, its props (name, type, enum values, default), its parts and one short example. Target: tens of KB, not the 641 KB of `kit/catalog.json`. Also each tag's full entry as its own JSON file, so a model fetches one on demand. The package ships generated JSON, not the `.ts` manifests (a browser cannot import `.ts`).
2. **JSON Schemas.** One schema per component, from its manifest (attributes by type and enum, parts as children), for constrained output or a tool's input schema; and the A2UI mapping (`kit/a2ui.ts`) as JSON.
3. **The validator as a module.** `parse` and `validate` (already pure ES) exported from the catalog package, runnable in a browser and Node; the command stays beside it.
4. **A loader in the runtime package.** `kit/core/loader.js`, generated data from each entry's `load`: it watches the DOM for `ui-*` and `block-*` tags and imports each one's CSS and define file once, the first time one appears (container items included). Tested in three engines: a tag inserted after load renders defined and styled; a file is fetched once.
5. **An A2UI adapter.** A function from A2UI component JSON to Affine markup through the mapping, its output passing the validator; tested on each of the 18 mapped components.

`check` gains lines for each: the index's size and that it names every registry tag, each schema accepts its manifest's examples and refuses its counter-examples, the loader and the adapter's tests.
