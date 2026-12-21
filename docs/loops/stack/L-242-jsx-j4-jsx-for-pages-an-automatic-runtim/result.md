# L-242 result

Status: record.

Built J4 of `docs/loops/jsx-core/plan.md` (D125, D128).

- `kit/core/jsx-runtime.js` (new): `jsx`, `jsxs`, `Fragment` over `h`; `jsx(tag, {children, ...p})` is `h(tag, p, ...[children].flat())`, the key is ignored.
- `packages/affine-ui/package.json`: export `./jsx-runtime` to `./core/jsx-runtime.js`.
- `scripts/check.mjs`: `CORE_PUBLIC` names `jsx-runtime.js`; `jsx.js`'s reason no longer says "no kit file does"; a new packages line bundles one `.jsx` through the built package in classic and automatic mode (core/jsx.js and `prop:`/`on:` names in the output) and a fixture with the export removed must fail.
- `kit/test/jsx.test.js`: one test (jsx, jsxs, Fragment, key ignored, a mounted comparison with a component).
- `kit/CLAUDE.md`: the core line edited in place; it now names `bind.js` and `jsx-runtime.js` (no line added).

Proof: `--only jsx` 547 passes in three engines; `--static` 511 passes, 0 FAIL, no skip. Red: the runtime test's first run failed on my own wrong expectation (three engines), not on the missing module; the module-missing red was not run separately (the import would throw). The packages line's red is its in-line fixture (export removed, errors > 0); I did not mutate the real template and rerun.

Picks, not confirmed: `jsxs` is the same function as `jsx`; no `jsxDEV` / `jsx-dev-runtime` export; the export name `./jsx-runtime` is the plan's; the packages line reuses the built folder copied into a scratch project, as the sideEffects line does.

## Red proofs (run in snapshots, since removed)

1. `kit/core/jsx-runtime.js` deleted, `check.mjs --only jsx`: FAIL `chromium: jsx: the automatic runtime builds what h() builds (...)`, the same for `firefox` and `webkit`; also FAIL on the package file-set line ("it holds each of the 253 files the sources name"), the package.json line (an export names a file it lacks) and the new `.jsx` bundling line.
2. `./jsx-runtime` removed from `packages/affine-ui/package.json`, `check.mjs --static`: exactly one FAIL, `affine-ui: a .jsx page bundles through the built package.json in classic mode (jsxFactory h) and in automatic mode (jsxImportSource affine-ui, which reads ./jsx-runtime), ...` (the first attempt used a BSD `sed` that did not edit, so it was rerun with Python and the FAIL then appeared).

Afterwards: `--only jsx` and `--static` green on the layer again.
