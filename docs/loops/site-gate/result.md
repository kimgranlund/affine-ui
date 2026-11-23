# L2 site gate: result
**Picks beyond the plan.**
- Derived figures come from each formula through a small calc evaluator (`tokenValues`, `site/pages.mjs`), not from `line`. Each is probed against its live token in a `.scope` at 10, 14 and 22; a blank figure in a geometry group fails. Colour and motion print none.
- Shown as code: recipes on a native `dialog` (dialog, drawer: written `open`) and blocks. Shells are live. Private components get no page.
- Home counts: settings = props (a token group's constants, 0 for a recipe); parts = children (a block's or shell's regions); properties = properties (a token group's derived). A missing status is blank; the name cell reads "name summary".
- Every table is `table.index.table`; an empty table is left out with its part; `span.status` holds the word only; later examples are specimens at 14px, captioned "Title, 14px".
- `site.css` (`@layer site`): `main#page { overflow-wrap: anywhere }`, reset to `normal` on `[data-specimen]`. The router ignores a hash not starting `#/`.
- The heavy fixture is real data plus 30 `select` clones with tags of their own, one heavy; it is served by `context.route`, walked at 380px and 22px text, and its load is counted in the DOM.

**What the plan got wrong.**
- "From `line`" is false where a formula floors: `--row-gap` is 4 at 10px; its line says 2.
- `import './site/site.js'` is dropped by esbuild (`sideEffects` lacks it), so the page rendered nothing; the entry inlines its text instead.
- Its `check.mjs` line numbers are stale. The sheet recipe's example uses `div[data-part=head]`, the plan `header`; both are styled.

**Hooks in `scripts/check.mjs`**, one place each:
- an import line, and `'site'` in the `--font-display` walk, the private-folder walk, the barrel walk and the layer rank;
- `section('site')` with `siteStatic` before `agents`, and `n !== 'site'` in the `--only` filter and its message;
- a bounded site part (120 s) after reach, under `!abandoned && (!partial || only.has('site'))`.
- Still omitting site: the header comment, the barrel and layer pass texts, the PARTIAL message.

**Proof.** Each line was made red once, then restored; the site part takes about 30 s for three engines.
- Static:
  - current: site.css edited with no build. Pages: the motion group skipped.
  - Tables: a note dropped, a column renamed, `max(` unreadable (blank figures). Specimens: one id for every label; `size="huge"`.
  - Fixtures: the id rule off; `suffixIds` off. Hooks: `site/x.js` importing a private folder, and one importing a barrel.
- Browser:
  - Loads: `document.title` not set (and, for real, site.js shaken away). Tables: `max` read as `min`.
  - 380px and heavy: `overflow-x: visible` on part bodies (and, for real, ACCESSIBILITY overflowing a folded label). Heavy: its DOM counts caught clones sharing the `ui-select` tag.

**Not proven.** In this tree `shell-app` is a flex row, so the `<header>` sits beside main: rerun `--only site` after the shell-lengths merge. The browser lines ran under `--only site` only.

**Guide sentences.**
- Root `CLAUDE.md`: a row "`site/` | Affine's own site: one generated file, a page per registry entry | `site/CLAUDE.md`"; add `site/dist/**` to "Never edit a generated file".
- `scripts/CLAUDE.md`: add `site/dist/site.html` to the build row and `site` to the `--only` names and the page folders of the layer and barrel sentences.
- `scripts/CLAUDE.md`, a line: "**site** (`scripts/site-check.mjs`): `site.html` is current, each entry has a page, tables equal a second derivation, specimens validate with no id twice, fixtures bite; per engine, in a 120 s bound, pages load clean, render their model and figures, and nothing scrolls sideways at 380px, heavy fixture included."

**For the recipe lane.** The markup is in `site/CLAUDE.md`: `table.index` (with `data-table`, `th[aria-sort]`, `td[data-part=figure][data-figure]`, `table` beside it); `status` draws its glyph; `count` is not emitted yet. Style no recipe class in `site.css`.
**For the wiring lane.** Use `siteHtml({ pages, assets })`. A table change goes in `tables()`/`COLUMNS` (pages.mjs) and `expected()`/`HEADS` (site-check.mjs). Decide whether `table` stays on the index tables.
