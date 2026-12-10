# L-297: the README after the first npm release, and the review's fixes for L-277

Asked: "Yes, build L-297" (2026-12-10), with the standing "Yes, build fixes" for the review of L-276 and L-277.
Scope: `README.md`, `llms.txt`, `examples/`, `CLAUDE.md` (one table row), `scripts/check.mjs`, `scripts/lib.mjs`, `scripts/validate.mjs` (only if a fix needs it).

## Facts
- 0.40.0 of `@affine-ui/tokens`, `@affine-ui/kit` and `@affine-ui/catalog` is on npm (2026-12-10) and jsDelivr serves it.
- The review's report: the L-277 half of `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/tasks/a45231dcad2c1cfcf.output` (findings 1 to 7), and `docs/STATE.md`, "The review of L-276 and L-277".

## Do
1. **Released routes.** Drop "The packages are not on npm yet", every "after the first npm release" (README, llms.txt) and the pre-release fallbacks phrased as waiting. npm first in each install, the clone route second ("to work on Affine itself").
2. **The validator command (blocking).** The route the page gives must run as written. In a project: `npm install -D @affine-ui/catalog`, then `npx affine-ui-validate --fragment page.html` (npx then resolves the local bin; no registry lookup). Say once that without the install, `npx -p @affine-ui/catalog affine-ui-validate …` fetches it. From a clone, name the command that works there (check `package.json`'s `validate` script and what it prints). The check runs the page's command **as written**, from where the page leaves the reader: install the built tarballs (`npm pack` of `dist/packages/*`) into a temp project offline, then run the README's exact command string there with npx kept offline (`--offline` or `npm exec --offline`), and compare its output with the README's printed block. No network in the check.
3. **The JSX example (blocking).** It must draw as the README says: add an `index.html` beside `app.tsx` (as `examples/bundler/` has) linking the token files and each used tag's stylesheet from the installed package, or another route that keeps `tsc` green under the example's own tsconfig. The README names what to open. The check: the stylesheets the page links cover every tag `app.tsx` uses (from the catalog's `load` lists), and, in the browser part, the bundled page loads with `ui-button` and `ui-input` at control height (30px at 14px text). Show it red with a stylesheet removed.
4. **Sentences:** `--fragment` does not report `within` and `needs-name` (state it where step 5 names the command, or make the validator report them under `--fragment` if that is small and right; say which you chose); `data-affine-theme` on `<html>` in `examples/plain-html/index.html` and README.md:68; the bundler commands say they run in `examples/bundler` (and that from a clone no install is needed).
5. **The check's four holes** (finding 6): the unmarked loader block in the README, a dropped marker in a folder that keeps another block (`scripts/lib.mjs` ~1841), the theming page's bare imports (`scripts/check.mjs` ~2746 reads only `../../dist/packages` addresses), the validator command text. Each: a line or fixture red under its mutation.
6. A row for `examples/` in the root `CLAUDE.md`'s "Where things are" table (it is at its budget: keep within 60 lines and 70 words a line; the check enforces it).

## Rules
- Never open, read or grep `.env` or `.env.example`.
- Do not commit or run git writes. Mutate only in `node scripts/stack.mjs snapshot L-297` copies. Test with `npm run build`, then `node scripts/stack.mjs test L-297 --static`, and `node scripts/stack.mjs test L-297 --only <names>` for any browser line you add.
- No network in a check line. Do not touch `docs/STATE.md`, `docs/decisions.md` or the registries.
- Write `result.md` here: what changed, each pick, each mutation and its red line, what did not run.
