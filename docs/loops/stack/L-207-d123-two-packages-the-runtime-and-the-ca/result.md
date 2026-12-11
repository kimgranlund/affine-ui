# L-207 result: D123, two packages built into dist/packages

Status: record.

Built. `npm run build` also writes `dist/packages/affine-ui/` (runtime) and `dist/packages/affine-ui-catalog/`, ignored by git (`/dist/`, root only, so `site/dist/` keeps its own line).

- Sources: `packages/<name>/package.json` and `README.md` with `__VERSION__` (the root version). `packagePlan`, `buildPackages` and the pure rules (`packageSetProblems`, `packageExportProblems`, `packageManifestProblems`, `resolveExport`, `packDry`) are in `scripts/lib.mjs`; `build.mjs` calls it.
- affine-ui: `kit/**.js` and `.css` less `kit/test`, with `kit/` dropped (`core/`, `components/`, `patterns/`, `blocks/`, `shells/`, so relative imports keep their targets), the built `tokens.*.css` (themes by `./tokens.theme-*.css`, new), `reset.css`, `fonts.css`. 247 files. Same export names as the root's, except that `./catalog.json` left the runtime (the name was already `affine-ui`).
- affine-ui-catalog: manifests, registries, `kit/manifest.ts`, `choices.ts`, `a2ui.ts`, `tokens/manifest.ts` and the theme sources at their repo paths; `catalog.json`, `catalog.md`; `bin/validate.mjs` (`affine-ui-validate`, a copy of `scripts/validate.mjs`). 122 files. Peer `affine-ui` at the same version.
- `scripts/validate.mjs`: a shebang, and the CLI reads `../kit/catalog.json` or else `../catalog.json`, and prints the one it read.
- Root `package.json`: `files` removed (it was private already); `exports` and `sideEffects` kept, since `check`'s layer and exports lines and `affine-ui/...` specifiers resolve through them.
- check: a `packages` section of 13 lines (ignore, rules on fixtures, file set and bytes and package.json per package, pack per package, a broken pack, page resolution, define files bundled alone, registries imported, the bin). Each rule is proved on fixtures; the file-set line was also red under a mutation (the plan taking `.ts` into the runtime), then restored.
- Sizes (`npm pack --dry-run`): affine-ui 416 KB gzipped, 1,611 KB unpacked, 247 files; affine-ui-catalog 458 KB gzipped, 2,066 KB unpacked, 122 files.

Picks, not confirmed: the catalog's export names (`./kit/*`, `./tokens/*`); the `files` allow-lists; both READMEs' wording; `fonts.css` in the runtime; `catalog.md` in the catalog only.
Not covered: no browser part; a real `npm install` of the tarballs and a page loading from them; nothing was sent to the registry.

Breaking against 0.39.0's package, for the next news entry (named in the runtime README's "From 0.39.0", L-211): `affine-ui/catalog.json` is `affine-ui-catalog/catalog.json`; the `kit/` and `tokens/` path prefixes are gone (`node_modules/affine-ui/kit/...` and `.../tokens/reset.css` now 404; the `exports` specifiers are unchanged); the manifests, the validator and the three built pages left `affine-ui`; new: `./tokens.theme-*.css`.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **Two packages (L-207, D123, 2026-12-08, the user's "Yes, build the split").** `npm run build` writes `dist/packages/affine-ui` (the runtime: components, patterns, blocks, shells, token CSS; the same export paths, plus `./tokens.theme-*.css`) and `dist/packages/affine-ui-catalog` (manifests, registries, `catalog.json`, `catalog.md`, the validator as bin `affine-ui-validate`, a peer dependency on `affine-ui`), from templates in `packages/`; the root package is private tooling (`files` gone). `npm pack`: runtime 416 KB gzipped, 247 files; catalog 458 KB, 122 files. A `packages` section of `check` (12 lines, each red on a fixture): the file sets, the pack, a page's imports through the runtime's exports, all 60 define files bundled from the package alone, the registries from the catalog folder, the bin's exits. Picks, not confirmed: the catalog's export names, both `files` lists, both READMEs, `fonts.css` in the runtime, `catalog.md` in the catalog only. Not run: the browser part, a real install of the tarballs. `serve.mjs` writes them at start since L-211 (rows of `outputs()`), without pruning. Nothing published.
