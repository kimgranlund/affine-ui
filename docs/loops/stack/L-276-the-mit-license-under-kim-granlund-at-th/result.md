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

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-276 and L-277 (2026-12-10, at 65e5fc14)** passed L-276 and failed L-277. L-276: the CI workflow ran green on GitHub (run 48592758986, at 12951541) and in a Node 22.18 Linux container; notes: the licence line holds only line 1 and the copyright, the root's `author` and `check.yml` are held by nothing. L-277, blocking: (1) the agent route's `npx affine-ui-validate …` does not run from a clone (no package of that name; npx asks the registry, and the name is unclaimed), and the check runs the bin by path instead of the page's command; since the release it is `npx -p @affine-ui/catalog affine-ui-validate`; (2) the JSX example imports no stylesheet and the README names none, so "You should see a labelled email field and a primary button" is false (unstyled in three engines), and its check asks only that the bundle holds `ui-button`. Notes: `--fragment` reports neither `within` nor `needs-name`; the plain-HTML example puts `data-affine-theme` on `<body>`, not the root; the bundler commands do not say where they run; four holes in the new lines (the loader block, a dropped marker, the theming page's bare imports, the validator command text); `examples/` has no row in the root's table. Its learning, for `scripts/CLAUDE.md` (at its budget): when a page shows a command and what you should see, have the check run that command as written from where the page leaves the reader, and load the result. The fixes go into L-297.
