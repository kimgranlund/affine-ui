# L-376 result

Status: record.

`scripts/lib.mjs` (2,400 lines, 190 exports, 230 top-level declarations) is split by concern. Each declaration is in exactly one new module (counted against the old file, 230 of 230), and every import resolves with no undefined name. Bytes are kept: nothing was rewritten but the paths a declaration imports.

## Modules (lines)

- `scripts/fs.mjs` 10: `root`, `at`, `read`, `sha256`.
- `scripts/build/` (the generators; none judges): `registries` 87 (the index), `work` 8 (S6 counters), `tokens` 103, `colour` 54, `themes` 61, `bundles` 53, `reads` 69, `catalog` 154, `catalog-text` 157, `pages` 76 (jig, demo), `site-data` 178, `outputs` 113 (`outputs()`, `build()`, `buildPackages`), `package-paths` 30, `package-schemas` 115, `package-types` 164, `packages` 113, `dtcg` 161, `readme` 47.
- `scripts/check/` (the rules that judged, moved out of the build): `schema-rules` 160, `package-rules` 130, `dtcg-rules` 52, `readme-rules` 238, `token-rules` 102, `only-names` 21; `entry-files.mjs` lists them in `NOT_SECTIONS`.
- `scripts/lib.mjs` 4: re-exports `siteData` (`site/format.test.mjs`, outside scripts/) and `catalog` (`validate.mjs`, which the catalog package ships byte for byte as `bin/validate.mjs`; changing its `./lib.mjs` import changed that file's hash).
- `pageScriptProblem` stays in `build/site-data.mjs`: `siteHtml` throws on it. Two cycles broken: `tokenKind` into `tokens`, `package-paths` out of `packages`; `demoHtml` reaches `outputs()` by `import()`.

## Proof

- Generated files: `npm run build` in an L-376 copy before (HEAD) and after, 475 files (`tokens.*.css`, `kit/catalog.*`, `site/dist`, `demo/dist`, `jig/dist`, `dist/packages`) compared by SHA-256: identical.
- `check:static`, before 633 passes, after 635, exit 0, no FAIL or skip. Sorted pass names, times dropped, differ in: `README: … holds (lib.mjs)` now `(check/readme-rules.mjs)`; the prototypes line names `scripts/build/registries.mjs` (where `PROTOTYPES` is) for `scripts/lib.mjs`, and its file counts grow (703 to 728, 652 to 671: new files); `scripts/lib.mjs: the global attributes` now `scripts/build/package-schemas.mjs: …`. Added: the two new lines.
- `stack.mjs test L-376 --static` green (633 passes, before the new lines); `--only pages,tokens` green, 805 passes, WebKit owed.

## The new lines (code rubric S8, layering half)

- `scripts: nothing under scripts/build/ (18 modules) imports from scripts/check/ or exports a rule (…Problems, but pageScriptProblem), and scripts/lib.mjs only re-exports`, and its fixture line (static and dynamic import, an exported rule, code in lib.mjs; a clean set passes), in `check/build.mjs`.
- Mutation in a copy: an `import '../check/shared.mjs'` in `build/tokens.mjs`, `export const mutantProblems` in `build/work.mjs` and `export const z` in `lib.mjs`: the real line FAILs naming all three; removed.
- Not built: the export bound. No source gives the number (the rubric row says "exports clustered by concern"). `site-check.mjs` has 42 exports and `token-schema.mjs` 36, so any bound is a pick for the user.
