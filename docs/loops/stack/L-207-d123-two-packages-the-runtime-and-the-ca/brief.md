# L-207: D123: two packages, the runtime and the catalog, built into dist/packages

Status: record.

Asked, in these words: "Yes, build the split"

Scope: `package.json`, `.gitignore`, `scripts/build.mjs`, `scripts/lib.mjs`, `scripts/check.mjs`, `scripts/validate.mjs`, `scripts/CLAUDE.md`, `README.md`, `packages`.

## What to build (D123 in docs/decisions.md; supersedes D122)

1. `npm run build` also writes `dist/packages/affine-ui/` and `dist/packages/affine-ui-catalog/` (ignored by git, like the other generated files, D63), each a complete npm package with its own `package.json` (name, the repo's version, description, license, `type: module`, `exports`, `sideEffects`, `files` if needed) and a short README. Source for each package's `package.json` and README lives in the repo (for example `packages/<name>/package.json` and `README.md` as templates the build fills with the version), so it is edited in one place.
   - **affine-ui**, runtime only: `kit/core`, and every component's, pattern's, block's and shell's `.js` and `.css` (no manifests, no tests, no guides), and the built token stylesheets (`tokens.geometry.css`, `tokens.color.css`, `tokens.color.srgb.css`, `tokens.motion.css`, `tokens.palettes.css`, the theme files) with `reset.css` and `fonts.css`. Keep the import paths a page uses today working (the root package's `exports` map: `./core/*`, `./components/*`, `./patterns/*`, `./blocks/*`, `./shells/*`, the token CSS names), so a page moves by changing the package name only. `sideEffects`: the define files and CSS.
   - **affine-ui-catalog**: every `*.manifest.ts` and `registry.ts` (kit and tokens), `kit/manifest.ts`, `tokens/manifest.ts`, `kit/choices.ts`, `kit/a2ui.ts`, the theme sources the token registry imports, `catalog.json`, `catalog.md`, and the validator (`scripts/validate.mjs` and what it imports) as a `bin` (`affine-ui-validate`) that reads its own `catalog.json`. Its `peerDependencies` names `affine-ui` at the same version.
2. The repo's root `package.json` becomes `"private": true` and keeps its scripts; its `files` and `exports` are no longer what is published (keep `exports` if a test or the demo resolves through it; say which).
3. `check` gains lines: each built package holds exactly its file set (no test, prototype, script outside the validator, guide, source JSON or `dist` page in either; no manifest in the runtime); every path in each `exports` and `sideEffects` exists in that package; `npm pack --dry-run` of each succeeds, with its size and file count printed; a page that imports a define file and links the token and component CSS through the runtime package's export names resolves (a static resolution of the exports map is enough); the validator `bin` runs from the catalog package's folder on a sample and on a counter-example. Each line red on a fixture first.
4. `scripts/CLAUDE.md` and `README.md` say what each package is and how to publish (from `dist/packages/<name>`, at the user's word, from a green batch).
Report each package's `npm pack --dry-run` size gzipped, unpacked and file count. Gate: `node scripts/stack.mjs done L-207` (static) and say what the browser part did not cover. Do not batch, publish to npm, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
