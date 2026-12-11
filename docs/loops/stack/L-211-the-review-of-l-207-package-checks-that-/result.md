# L-211 result: the review of L-207, package checks that can fail

Status: record.

Built, all in `scripts/`, `packages/`, the root `CLAUDE.md` and `.claude/settings.json`; the full check has not run (the orchestrator batches).

1. **File set.** `check`'s packages section derives what each package must hold from the sources, not from `packagePlan`: the runtime, from every `load.css`, `load.define` and `load.script` of the index (`kit/` and `tokens/` dropped), each `kit/core/*.js`, each registry component's class, define and CSS file, the token files and each theme in `THEMES`; the catalog, from `manifestFolders` of each layer and of `tokens`, each private registry and manifest, the six registries, `choices.ts`, `a2ui.ts`, the two `manifest.ts`, each theme file, `catalog.json`, `catalog.md` and the bin. Every expected path must be on disk and have a source.
2. **sideEffects.** A line copies the built runtime into `node_modules/` of a temporary page, bundles `import 'affine-ui/components/button/button.define.js'` with esbuild and holds that the output registers `ui-button`; the same with the define glob taken out of the copied `package.json` must not. (L-212: now each of the 60 define files, each in its own bundle, must register its own tag; the glob narrowed to `./components/` or gone fails.)
3. **Shebang.** The catalog copied to a temporary folder, `bin/validate.mjs` made executable and run by its path validates a button (first line `#!/usr/bin/env node`); with its first line cut it does not run.
4. **Catalog exports.** Every file of the package (but the three exempt) resolves through `exports` to itself; the README's four names (`catalog.json`, `catalog.md`, `kit/`, `tokens/`) are each in the README and each has an export that reaches a file; fixtures without `./tokens/*`, `./kit/*` or `./catalog.json` are caught.
5. **`dist/packages` generated.** Its files are rows of `outputs()` (`packageRows`, 386 rows with the others), so the determinism and ignore lines cover them; `buildPackages` writes the same rows and removes files and emptied folders a path left; `build.mjs` prints a summary, not 380 names. `.claude/settings.json` denies edits to `dist/**`; the root `CLAUDE.md` names `dist/packages/` in the build comment and the generated list; `stack.mjs` ignores `dist/` for `done`, and `batch` copies `dist/packages` to `.green/green-<n>/packages/` and prints it (a snapshot without it is not tagged; two fixtures in the gate line). `scripts/CLAUDE.md` names the packages in the build row and in item 5 of "What `check` covers" (sharpened the build row to stay under 70 words).
6. **Sentences.** Runtime README: the bare import needs a bundler or import map (the example is the relative form), the load sentence, and a "From 0.39.0" list. Catalog README: `.ts` source, Node does not run it under `node_modules`. `scripts/validate.mjs`: from the package (no `lib.mjs` beside it) the usage reads `affine-ui-validate [--fragment] <file|->` and the missing-catalog hint says to reinstall, never `npm run validate`; held by nothing. L-207's `result.md`: 13 lines, the name and `./catalog.json` sentence, the breaking list for the news.

## Mutations (each run through `node scripts/check.mjs --static`, then restored)

| Mutation | Result |
|---|---|
| `packagePlan` drops `kit/components/select/select.css` | FAIL affine-ui: it holds each of the 230 files the sources name (old line green) |
| drops `kit/core/toast.js` | the same FAIL |
| drops `kit/core/jsx.js` | the same FAIL |
| drops `tokens/tokens.theme-glass.css` | the same FAIL |
| drops `kit/a2ui.ts` (catalog) | FAIL affine-ui-catalog: it holds each of the 119 files the sources name |
| my own: drops `tokens/reset.css` | that FAIL, and the package.json and page-resolution lines |
| `./**/*.define.js` out of `packages/affine-ui/package.json` | FAIL affine-ui: a bundler ... registers ui-button (no other line) |
| shebang out of `scripts/validate.mjs` | FAIL affine-ui-catalog: bin/validate.mjs starts #!/usr/bin/env node |
| `./tokens/*` out of the catalog's `exports` | FAIL affine-ui-catalog: each of its 119 files resolves through its exports |
| `cpSync` of `dist/packages` out of `stack.mjs` batch | FAIL the gate line (the kept-packages fixture) |

`npm run check:static` after: exit 0, "all checks passed".

Picks, not confirmed: the catalog expectation counts a private registry only where its folder has one; the exports line exempts `package.json`, `README.md` and the bin; the bin's mode is set by the fixture (npm sets it on install), the built file itself stays 0644; `.green/green-<n>/packages/` as the kept place. Left: the bin's usage text and missing-catalog hint have no assertion; `affine-ui/catalog.json` has no redirect (breaking, named in the README).

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review's fixes (L-211, 2026-12-08, the user's "Yes, build fixes").** The package file-set line takes its expected set from the sources (every catalog `load` path, every `kit/core/*.js`, each component's files, each registered theme; for the catalog every registry and manifest), not from `packagePlan`: the review's four drops and `tokens/reset.css` are each red. New lines, each red under its mutation: a define file bundled through the built runtime's `package.json` registers its tag (the `sideEffects` glob), the bin runs as an executable (its shebang), every catalog export resolves. `dist/packages` is a row of `outputs()` (the determinism line covers it), denied to edits in `.claude/settings.json`, named in the root `CLAUDE.md`; `buildPackages` prunes files and folders a path left; `stack.mjs batch` keeps a copy in `.green/green-<n>/packages/` (a pick), with a fixture. The runtime README has a "From 0.39.0" list of the breaking moves; the READMEs', the validator's and L-207's `result.md` sentences corrected. Held by nothing: the bin's usage and missing-catalog texts. The catalog's `load` paths and its `.ts` under `node_modules` are L-208's (its brief amended). No LICENSE (answered in D135).
