# L-276 result

Status: record.

## What changed

- `LICENSE` at the root: the standard MIT text, "Copyright (c) 2026 Kim Granlund".
- `"author": "Kim Granlund"` in the root `package.json` and in `packages/affine-ui/package.json` and `packages/affine-ui-catalog/package.json`, so both built packages carry it.
- `scripts/lib.mjs`: `packageSourcesSync` lists `LICENSE`; `packagePlan` copies it to the root of both packages (so the prune keeps it and the "equal to its source" line holds it byte for byte); `packageManifestProblems` refuses an author other than "Kim Granlund".
- `scripts/check.mjs`: `LICENSE` is a third allowance (with a reason) of the ceiling line; the catalog's "resolves through its exports" line exempts it from the export test (its count is now `disk.length - 5`); the manifest fixtures hold the author (sound fixture gains it, two new fixtures: none, another); a new line per package, "it holds the MIT LICENSE under Kim Granlund and its package.json names that author", with three fixtures (no file, no author, another name), each refused exactly once.
- `.github/workflows/check.yml`: on push to main and on pull request, `permissions: contents: read`, one job on ubuntu-latest: `actions/checkout@v4`, `actions/setup-node@v4` (node 22.18, npm cache), `npm ci`, `npm run check:static`. No browser, deploy, publish, release, schedule or review action.

## Proof

- `npm run build` writes `LICENSE` into both `dist/packages/*`; `npm pack --dry-run --json` in each lists `LICENSE`, and each `package.json` has the author.
- `npm run check:static` exit 0, no FAIL, no skip (main tree).
- A clean snapshot of HEAD plus the layer, its `node_modules` link removed, `npm ci` then `CI=true npm run check:static` in an empty environment: exit 0, "all checks passed".
- Mutations in the snapshot, each red: the plan dropping LICENSE (four FAIL lines: ceiling and the new line, both packages); the catalog template without an author; LICENSE naming someone else; the allowance removed (see the report for each).

## Picks, not confirmed

- `LICENSE` is not in either package's `files` list: npm packs it by itself, and `packageExportProblems` would refuse a `files` entry that matches nothing special-cased.
- The workflow pins majors (`@v4`), Node `22.18` as in `engines`.
- The static check on Linux was not run (this Mac only); `npm ci` and the check ran in a clean tree, not on Ubuntu. The one macOS call in the check (`ioreg` for the screen lock) is guarded by `process.platform === 'darwin'` and sits in the browser part, which `check:static` does not run.
- `scripts/CLAUDE.md` is at its 60-line budget, so it names no workflow.
