# L-375 result: the check's own work once per run

Status: record.

## Before and after (`check --static`, this machine, one sample each, other layers running: noisy)

| | before | after |
|---|---|---|
| wall time | 2:50 (`time npm run check:static`) | 2:07 in the tree; 88 s in `stack.mjs test L-375 --static` |
| `catalog()` | 8 | 2 |
| `index()` | 16 | 2 |
| `siteAssets()` (esbuild bundles) | 3 static, and the heavy fixture's one more per engine (by reading, not counted) | 2 |
| `npm pack` (tarballs) / `npm install` | 12 (3 + 3 + 3 tarballs, 3 dry runs, 1 fixture) / 4 | 8 (3 tarballs, 1 strip-meta repack, 4 dry runs) / 3 |
| browsers per engine | 2 (examples, then browser) plus the site's own | 1 shared, the site's own kept |
| pass lines (static) | 628 | 633 (+6 new, -1 removed) |

The floor is two, not one: the build section derives, and the determinism line derives again apart on purpose, or it would compare a thing with itself.
Counters: `work` in `scripts/lib.mjs` (index, catalog, siteAssets), held by `WORK_FLOOR`; the pack and install counts came from a preload that wraps `spawnSync` (scratch, not kept).

## Changes

- S6: `check/build.mjs` derives index, catalog, site data and assets once into `S.derived`; `outputs({idx, cat, data, assets})` takes them; `buildPackages({rows, built})` only prunes what `build` wrote. Schema, generated, packages, site (static and per engine) read `S.derived`; `heavySite(derived)` is made once for the three engines (`S.heavy`). `S.derived` was frozen deeply for one full static run in a copy: no section mutates it.
- Packs: `packages.mjs` packs and installs the three packages once (`S.installed`, removed at process exit); `examples.mjs` copies that install; the catalog-alone line reuses the catalog tarball and repacks only its strip-meta copy.
- Browsers: `launchShared`/`closeShared` in `check/shared.mjs`; examples and browser take one browser per engine; `check.mjs` closes what is left (bounded 10 s).
- S5: `scripts/strip.mjs` (`stripCss`, `stripJs`, no import: `token-schema.mjs` runs in the browser and `theme.mjs` is bundled into a published bin) replaces 17 copies; space is the fill, as a comment ends a token (a pass line differed in none); the three `//` rules are one (not after `:`, a quote, a word or `\`).
- S7: `say(kind, text, out)` in `check/shared.mjs` prints stale, note and time (16 sites); browser.mjs passes its engine's sink.
- S1: the vocabulary line `check(true, ...)` is gone (named: "docs/vocabulary.json: each rename in use has the totals ..."). The records branch line: `heldBranch` takes a detached tree that holds `docs/loops/stack/queue.json` as main.

## New lines and their mutations (each seen red in a copy, `--static`)

- "check: no section holds a constant-true check call or a direct console.log of a stale, note or time line": a `check(true` and a console.log note added in vocabulary.mjs. Its fixtures line (13: spaced, split, each quote, comments, real tests) is its own.
- "docs/STATE.md: an "In progress" section is refused on main and on a detached snapshot ...": `heldBranch` without the queue.
- "check: stripCss leaves a space ...": the fill changed to ''.
- "check: the index, the catalog and the site's assets were each derived at most twice" and its fixture: an extra `catalog()` read 3, 3, 2.
