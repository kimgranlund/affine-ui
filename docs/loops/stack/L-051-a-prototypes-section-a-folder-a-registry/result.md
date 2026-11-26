# L-051: A prototypes section: result

Status: record.

D60, built: a folder, a registry with a status per prototype, a sixth tab on the site and a light check.

## What changed

- `prototypes/CLAUDE.md` (new, 21 non-blank lines by `check`): what a prototype is, when to make one, how to build it, and whether, when and how to reference one, in Consume and Author. It says the folder may move and what a move changes: the pages' relative links, `PROTOTYPES` in `scripts/lib.mjs`, and three records that name the path (the root table, `.claude/CLAUDE.md`, the vocabulary's evidence, which `check` holds).
- `prototypes/registry.ts` (new): the type is declared in the file and imports nothing. Each entry has `id`, `name`, `summary` (one sentence), `status`, `date` and, for a promoted entry only, `became` (the item's folder).
- `prototypes/example/index.html` (new): the seed. It is one `ui-card` with a `ui-button`, linking `../../tokens/` and `../../kit/`, with status `example`.
- `scripts/lib.mjs`: `PROTOTYPES` (the folder's one name outside the check) and `prototypes()`, which reads the registry and gives each entry its served address (`/<folder>/<id>/`). It returns `[]` when the folder is not there. `siteData()` passes them to the site. The index and the catalog do not take them.
- `site/copy.mjs`: the sixth tab (Prototypes, last), the layer sentence, and `PROTOTYPES_NOTE`, which says what a reader of the published single file sees.
- `site/pages.mjs`: the route `#/prototypes`, the table `prototypes` (Name, What it tries, Status; spans 3 + 5 + 2 beside, 3 + 6 + 3 folded, as the index has) and the note above it. Each name links to the prototype's own page.
- `scripts/site-check.mjs`:
  - The page is derived a second time, with its table and its links (`hrefs`). The address is derived again from `PROTOTYPES` and the id, never taken from the generator's `href`.
  - `HEADS` and `SPAN_TWIN` cover the new table.
  - `barWalk` takes the tab count from `TABS`, no longer a literal five. The three messages say six, or the count.
  - `/prototypes` is added to `GRID_PAGES` and to the bar walk's pages.
  - Three new fixtures on a registry of their own, built through `sitePagesFrom` (a row dropped, a link to another address, a generator writing another address), so they bite whatever the folder holds or wherever it has gone.
- `scripts/check.mjs`: a section `prototypes` with three lines:
  1. The registry is well formed and matches its folders, and every prototype page links only existing `kit/`, `tokens/` or its own files, by relative paths. It reads HTML `href`/`src`, JS imports and CSS `@import`/`url()`, in any case and spacing, with comments stripped (`//` only in script files: in HTML and CSS it starts a protocol-relative address, which fails).
  2. The reverse rule: nothing under kit, tokens, site, demo, jig or scripts names a path under the folder. Code is read with its comments stripped and prose as written. Built `dist` files are skipped, and so are `scripts/check.mjs` and `scripts/lib.mjs`.
  3. The fixtures: 21 for the first line and 8 for the second. Each rule goes red, and a link only in a comment, the route `/prototypes`, a built file and the exempt generator pass.
- Proof on the real tree, run once and then restored: a status `wip` in the registry turned the registry line red, and with it the site's "is current" and tables lines. A file `site/zz-proto-break.mjs` importing the registry turned the reverse line red. The href in `lib.mjs` without its slash turned the site's parts line red (`prototype links [["Invite card","/prototypes/example"]], expected [["Invite card","/prototypes/example/"]]`). `PROTOTYPES` set to a folder that is not there (the move) gave `check:static` exit 0: nothing to hold, an empty list, every fixture still biting.
- `CLAUDE.md`: one row in the folder table, which brings it to 60 non-blank lines, the budget.
- `site/CLAUDE.md`: the routes, the six tabs, and one line on `#/prototypes`. It does not name a path under the folder, which the reverse rule forbids there.
- `scripts/CLAUDE.md`: the site line of "What check covers" is shortened, and the prototypes section is added to it. The file stays at 60 lines.
- `.claude/CLAUDE.md`: one Consume line, "a prototype, not a layer or a lane". The skill is unchanged.
- `docs/vocabulary.json`: the concept `prototype` (37 terms).

## Picks, not confirmed

- **The status list:** `example`, `trial`, `promoted`, `dropped`. The fourth, `example`, exists because the repo holds no unregistered trial page, and the brief wants a seed whose status says what it is.
- **The seed:** "Invite card", an example that tries nothing. `demo/` and `kit/test/` hold no trial page outside a registry. `kit/test/trigger.html` is a test page.
- **The tab's place:** last, after Stories. Home's index, the Settings "Show everything" index and the catalog do not list prototypes.
- **`became`** is a folder path from the repo root (`kit/components/<id>`), held to exist.
- **The seed's date** is 2026-11-26, the layer's UTC start day in its log; the local date was 2026-11-25.
- **Own files:** a prototype may also link files inside its own folder. The brief named only the kit and the tokens. A trial often needs a script of its own, and those files move with it.
- **The exemptions** of the reverse rule are `scripts/check.mjs` (the check) and `scripts/lib.mjs` (the one name, `PROTOTYPES`). `site/pages.mjs` and `scripts/site-check.mjs` take the address from the data and do not name the folder. Markdown under those folders counts as naming.
- **Comments:** a link or a name only in a comment passes (an inline `<script>` keeps its `//` comments, so a commented import there counts), as the house convention has it (`check.mjs`, the alias-read fixture).
- **Links:** an absolute `/…` path, a URL or a `data:` link fails.
- **The note** on the page is the builder's wording, and so is the layer sentence.
- **No kit rule binds a prototype's own code** (`prototypes/CLAUDE.md`).

## Found

- **The brief's path is off by one level.** It says "relative links into `../kit/` and `../tokens/`". From `prototypes/<id>/index.html` they are `../../kit/` and `../../tokens/`, and the guide and the check use the real depth.
- **The table at 320 and 380px.** The Prototypes table scrolls inside its body, and the Status column is off screen until scrolled. Every index table below the pattern's least width does this.
- **The demo overlaps with prototypes.** `demo/CLAUDE.md` calls the demo "the place to try a new component in context", which a prototype now also is. That file is out of this layer's scope and was left as it was.
- **The bar fold.** With six tabs at 320px the tabs fold onto two lines under the wordmark (Stories and Prototypes on the second). At 380px Prototypes alone takes the second line. At 850 and 1340px the bar is one line.
- **Screenshots, Chromium only,** in `shots/`: the Prototypes page at 320, 380, 850 and 1340px, Home at 1340px, and the example prototype at 1340px. All six were read. The button's white text on sky 9 barely shows, as `docs/STATE.md` already records.

## Now false in docs/STATE.md

- "the tabs Components, Patterns, Blocks, Tokens and Stories": Prototypes is now the sixth tab.
- `site/CLAUDE.md`-style counts of "five tabs" in the bar's description.
- The vocabulary's 36 terms are now 37.
- `npm run check:static`'s pass count (371) and the full check's figures.
- "Next" item 1 and item 5 list the prototypes section (D60) as proposed or to build. It is built.
- "A prototypes section … waits on their word" is no longer true.

## Check

- **`npm run build`:** passed.
- **`npm run check`:** exit 1, with 7,115 passes.
  - The full run was before the last fixes (the derived href, the fixtures moved onto their own registry, `//` in scripts only), which touch static lines alone; the final `npm run check:static` is below.
  - The static part has 393 passes, 0 FAIL and 0 skip. Each of the three engines has the same passes, and Chromium one more (2,241 / 2,240 / 2,240).
  - There are three FAIL lines, the same test in each engine: "agent: a limit option bounds snapshot, query and act's values; …". That test is L-054's work in progress, `kit/test/agent*.test.js` in this checkout, and outside this layer's scope.
  - The site's lines pass in all three engines. That includes the bar walk with six tabs at 320, 380, 850 and 1340px, and the grid walk on `/prototypes` at every width.
  - Three `stale` lines: the site and the demo are published behind their source, and the Runs board is five rows behind.

- **The final `npm run build` and `npm run check:static`**, after every fix: exit 0, with 393 passes, 0 FAIL, 0 skip and the same three `stale` lines.

## Not done

- No screenshot in Firefox or WebKit (the brief asks for Chromium).
- The site is not republished. The `stale` lines are the orchestrator's to clear.
