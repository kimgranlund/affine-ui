# L-013 result: generated reads and the reverse index (schema stage 3)

Status: record.

The user's words: "Yes, build both". Which element reads which token is now generated from the stylesheets: no list is written by hand, and the query table in `docs/loops/type-roles/result.md` is not used by any generator or check.

## What is generated

- **The reader** (`cssReads` in `scripts/lib.mjs`). It is a scanner, not a pattern:
  - It skips a comment whole, and a quoted string whole, escapes included.
  - It takes `var(` in any case, followed by white space, a line break or a comment, and also when nested in another `var()`'s fallback.
  - It keeps a name's case. A declaration (`--x: …`) is not a read.
  - A read counts when its name is a system token: a group manifest's constants or derived, or `--font-mono`, which `tokens/fonts.css` declares and no group does. Colour roles, the faces and the focus ring are included, which the hand-written manifest `tokens` field leaves out.
- **The items** (`readItems`, `readsFrom`):
  - Every component, with its base file (`toggle.css`, `text.css`) counted as its own.
  - Every pattern, by id.
  - Every block and shell. A private component's reads count to its owner: `shell-app-sidebar` to `shell-app`.
- **`kit/catalog.json`**:
  - Each component has `reads`, in system order.
  - The top-level `readBy` gives, for each token, its readers under `components`, `patterns`, `blocks` and `shells`, in registry order.
  - `readBy` holds every token at least one element reads, plus every token with guidance, which gets empty lists when nothing reads it.
  - The hand-written manifest `tokens` field is unchanged.
- **`kit/catalog.md`**: a "## Read by" section after Colour, with one line per guided token (89). A token no kit stylesheet reads says "nothing in the kit".
- **The site** (`site/pages.mjs`): each token sheet has a "Read by" part after Constants, a table `readers`.
  - Columns: Token, Components, Patterns, Blocks and shells.
  - Spans: 2 + 4 + 2 + 2 beside the label, 3 + 3 + 3 + 3 folded.
  - Rows: the group's tokens, derived then constants as the sheet prints them, that some element reads.
  - Each reader links to its page under the name that page uses: the tag, or a pattern's selector. A name never breaks inside: the cell is `td[data-tokens]`, the index pattern's hook for a default.
  - A column empty on every row is not drawn.
  - The table holds names only, with no sentences, so nothing is printed twice.

## Counts (this tree)

- 129 tokens in `readBy`:
  - 74 are read by at least one element.
  - 55 are guided and read by nothing in the kit: the type helpers and the sm and lg sizes, `--text-subheading`, `--text-display`, `--leading`, the 24 alias steps, `--font-body` and `--font-display`.
- 628 element-token reads across the four layers; 360 of them are components' `reads`.

## Check (`scripts/check.mjs`, section generated)

- `kit/catalog.json: every component's reads and the reverse index readBy equal a second derivation from the stylesheets (129 tokens, 628 reads …)`.
  - The second derivation uses check's own reader (`varCalls` after `stripComments` and a string cut), over `elementsFrom` and `patternItemsFrom`.
  - The two are compared as sets.
- `kit/catalog.json reads: … (21 fixtures)`:
  - Nine forms run through both readers: `VAR(`, a line break, a comment after `var(` and a nested fallback must count; a commented read, a read inside double or single quotes, a declaration and `--slotted` must not.
  - A read dropped from `readBy` and from its component's `reads` must be reported.
  - A read added to `button.css` only in a comment or a string must not be reported.
  - A real read added to `button.css` must be reported as missing.
- `kit/catalog.json reads: no generator or check names docs/loops/type-roles …`:
  - Seven sources are scanned: lib, build, check, site-check, pages, copy and site.js.
  - The needle is built at run time, so check.mjs does not match itself.
  - A fixture text that reads the file must be caught.
- The leak line no longer searches the catalog for the manifest `tokens` field's names, because the generated `reads` print them on purpose. The `tokens` key is still banned, and so are property names, file, class and behaviour.
- Site (`scripts/site-check.mjs`):
  - `HEADS`, `DROP`, `SPAN_TWIN` and `expected()` derive the Read by rows a second time from the catalog's `readBy` and the manifests.
  - A new rule holds each reader's link text and href.
  - Two new fixtures: a reader dropped from a cell, and a link swapped to another page.
  - The heavy fixture keeps `readBy`.

## Last full check

I ran `npm run check` once, after the last source edit, with `npm run build` run just before it. It exited 0 with 6,619 passes: Chromium 2,077, Firefox 2,076 and WebKit 2,076, with the rest static. It reported 0 FAIL and 0 skip, and one `stale` line: the site, which has to be republished.

## Red then green

1. With `cssReads`' comment skip removed, the fixtures line FAILed. Restored, it passed.
2. With the second reader's string cut removed, the fixtures line FAILed. Restored, it passed.
3. With a `tokens: m.tokens` key put back into each catalog component, the leak line and "catalog.json is current" FAILed.
4. With each component's property names put into the catalog, the leak line FAILed ("kit/catalog.json holds icon's --icon-box-size").
5. With `readsFrom` emptying every `shells` list, the reads line FAILed ("126 tokens, 617 reads"), and so did the catalog-current lines.
6. With `site/pages.mjs` dropping the first component reader of each row, two lines FAILed: "tables equal their manifests" ("/tokens/control readers row 2 …") and the page line ("Read by links …").

Each was restored, and the static check is green.

## Picks, not confirmed

- The names `reads` (per component) and `readBy` (top level). `readBy` already names a different field, `color.layers[].readBy`, which says who reads a layer in words.
- The catalog lists components only, so only they carry `reads`. Patterns, blocks and shells show up only through `readBy`, with no new catalog entries for them.
- A private component counts to its owner, because it has no page.
- `--font-mono` counts as a system token, but has no row on any sheet, since no group declares it.
- `readBy` keeps guided tokens that nothing reads, with empty lists. The site's table leaves such tokens out; `catalog.md` says "nothing in the kit" for them.
- The site's "Read by" is a part of its own, not a column, because the derived table is already six columns. Its spans and its place after Constants are also picks.
- The catalog.md section's place (after Colour) and its sentence.

## Not seen by the reader (stated in `cssReads`' comment)

- A name written with a CSS escape (`var(--\62 order)`), which is left out.
- A read in a script, for example a block's class reading a value.
- A class in markup: `.ty t-label` reads type tokens through `type-roles.css`, which is in no element's stylesheets.
- An `@import`.
- A token read by a page (demo, site).
- `url(` with an unquoted `/*` inside, which no kit stylesheet has.

## Seen on screen (Chromium, 1280 and 400px)

- **1280px.** Screenshots of `/tokens/control` and `/tokens/color` are in the session scratchpad (`…/scratchpad/L-013/`).
  - The Read by part sits under Constants, its label on the label column.
  - Names wrap only after a comma. The first build broke `ui-popover` at its hyphen; the `data-tokens` cell fixed it.
- **400px.** The table is at the index pattern's least width (two sidebars) and scrolls inside the sheet's body; the page does not scroll sideways.
  - A name longer than its three-column cell is cut at the cell's edge and scrolls inside it, the same as a Default cell: `ui-date-picker`, `ui-field-group`, `nav.breadcrumb`, `dialog.drawer`.
  - The Blocks and shells column starts past the right edge until the body is scrolled.
  - Nothing there shows that a cell scrolls.
