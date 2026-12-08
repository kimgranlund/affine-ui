# L-211: The review of L-207: package checks that can fail, sentences, dist/packages as a generated output

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `scripts/check.mjs`, `scripts/lib.mjs`, `scripts/validate.mjs`, `scripts/stack.mjs`, `scripts/build.mjs`, `scripts/CLAUDE.md`, `packages`, `README.md`, `CLAUDE.md`, `.claude/settings.json`, `docs/loops/stack/L-207-d123-two-packages-the-runtime-and-the-ca`.

## What to build

The review of L-206 and L-207 (2026-12-08, at b2a8a777; recorded in `docs/STATE.md`) failed L-207. The user: "Yes, build fixes". Two of its blocking findings (the catalog's `load` paths are repo paths, and Node refuses `.ts` under `node_modules`) go to L-208, which reshapes the catalog package; this layer does the rest.

1. **Blocking: the file-set line cannot fail on a dropped file.** `scripts/check.mjs` ~2086-2091 takes its expected set from `packagePlan`, the build's own function: removing `components/select/select.css`, `core/toast.js` and `core/jsx.js`, or `tokens.theme-glass.css` from the runtime's plan, or `kit/a2ui.ts` from the catalog's, leaves `check:static` green. Give the line an expectation the plan does not make, derived from the sources: every `load.css` and `load.define` of every catalog entry (mapped to its package path), every `kit/core/*.js`, each component's class, define, CSS file; each theme in `tokens/themes/registry.ts`; for the catalog, every registry and manifest, `choices.ts`, `a2ui.ts`, `kit/manifest.ts`, `tokens/manifest.ts`. Prove each of the review's four drops red, and one more of your own.
2. **Unheld: the runtime's `sideEffects` glob.** Without `./**/*.define.js` esbuild bundles a define import to 0 bytes. A line that bundles a define file from the built package (as the package's own consumer would, through its `package.json`) and holds that the output registers the tag; red with the glob removed.
3. **Unheld: the bin's shebang.** A line that runs the bin as an executable (not `node bin/validate.mjs`), or reads its first line and its mode; red with the shebang removed.
4. **Unheld: the catalog's `exports`.** Every export of the catalog package resolves to a file in it, and each folder export names what the README promises; red with `./tokens/*` removed.
5. **`dist/packages` as a generated output.** A row of `outputs()` in `scripts/lib.mjs` (as `scripts/CLAUDE.md`'s Author rule asks), so the determinism line covers it; a deny of edits to `dist/**` in `.claude/settings.json` beside the other generated files; named in the root `CLAUDE.md`'s build comment and "Never edit a generated file" list; `stack.mjs batch` keeps a copy in `.green/green-<n>/packages/` and prints it, since publishing is from a green batch. `buildPackages` removes folders a path left. Add `packages` to `scripts/CLAUDE.md`'s "What `check` covers" list (it is at its budget: sharpen a line to make room).
6. **Sentences.**
   - `packages/affine-ui/README.md` ~10: the bare-import snippet defines nothing in a browser without a bundler or an import map; say so, or give the relative form `import './node_modules/affine-ui/components/button/button.define.js'`.
   - Its ~13: "A page loads what it uses: each tag's define file and stylesheet, a base's stylesheet first (`text-field.css` before `input.css`), and a child tag's own (`ui-option` for `ui-select`); the catalog's `load` lists them."
   - `packages/affine-ui-catalog/README.md` ~13, until L-208: "`kit/` and `tokens/`: the manifests and registries as `.ts` source, to read or to bundle; Node does not run `.ts` under `node_modules`."
   - `scripts/validate.mjs` ~611 and ~627: the bin's usage and its `--fresh` hint must not name `npm run validate` or `bin/lib.mjs` when run from the package (tell the two apart).
   - L-207's `result.md`: the section has 13 lines, not 12; "a page changes the package name only" is false (the name was already `affine-ui`; `./catalog.json` left the runtime).
   - Breaking against 0.39.0's package, named nowhere: in the runtime README (a short "From 0.39.0" list) and in L-207's `result.md` for the next news entry: `affine-ui/catalog.json` is `affine-ui-catalog/catalog.json`; the `kit/` and `tokens/` path prefixes are gone (`node_modules/affine-ui/kit/...` or `.../tokens/reset.css` now 404; the exports' specifiers are unchanged); the manifests, the validator and the three built pages left `affine-ui`; new: `./tokens.theme-*.css`.
   No LICENSE file yet (the holder is the user's question); do not write one.

Prove every new line red under its mutation, then green. Run `npm run check:static`, then `node scripts/stack.mjs done L-211`. Write `result.md` with each mutation and its result.
