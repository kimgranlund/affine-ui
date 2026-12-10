# L-282: the three-package cut (D137), version 0.40.0

Status: maintained.

Built: `@affine-ui/tokens` (CSS only: geometry, color, color.srgb, motion, palettes, reset, fonts, `all.css`, `themes/<id>.css`, `groups/<id>.css`), `@affine-ui/kit` (exact dependency on the tokens, `elements.d.ts`, `react.d.ts`, `jsx-runtime`, `jsx-dev-runtime`), `@affine-ui/catalog` (optional peer on the kit). A `CHANGELOG.md` in each from `site/news.mjs`; a 0.40.0 news entry; every old specifier renamed (catalog `load`, loader table, READMEs, examples, `llms.txt`, checks).

Checks: `npm run build`, `npm run check:static` (no FAIL, no skip), `check.mjs --only a2ui,loader,pages` exit 0, `npm pack --dry-run` in each package, a scratch install of the three tarballs (a component, a token file, the validator module and bin). The registry dry run of the release command was not run: settings deny it.

Fixtures red (inside the check lines): an export whose name is not its file's path; a file dropped from each package's set; `all.css` with an `@import`, layers in the wrong order, a part missing; a group file with a needed group cut out; the catalog packed without `peerDependenciesMeta`; nine mutations of the two `.d.ts` files and nine bad TypeScript files; a JSX build without `./jsx-runtime` or `./jsx-dev-runtime`.

Picks, not confirmed: the one alias exception (`./jsx-runtime`, `./jsx-dev-runtime`); a group file holds the groups it reads, first; `all.css` is geometry, color, motion, reset; the news sentence's list of breaking changes (from STATE); `@types/react` 19.3.3 a devDependency. Not done: Vite dev mode.
