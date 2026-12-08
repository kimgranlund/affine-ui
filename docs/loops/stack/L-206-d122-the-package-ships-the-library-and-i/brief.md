# L-206: D122: the package ships the library and its built pages

Status: record.

Asked, in these words: "Yes, trim it"

Scope: `package.json`.

## What was built (by the orchestrator; D122)

`package.json`'s `files` is `kit` (with `!kit/test`), `tokens`, `demo/dist`, `jig/dist`, `site/dist` and the generated catalog and token files; `prototypes`, `scripts`, and the demo's, jig's and site's sources are gone. `npm pack --dry-run` before: 33.1 MB gzipped, 39.9 MB unpacked, 718 files; after: 1.85 MB gzipped (1,938,638 bytes), 9.3 MB unpacked, 419 files. The largest file left is `site/dist/site.html` (4.2 MB raw). `exports` and `sideEffects` unchanged (`./demo/icons.js` in `sideEffects` names a file the package no longer ships; harmless). Gate: the static check.
