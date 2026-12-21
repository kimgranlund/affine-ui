# L-020: The site's entries projected from the index (schema 5c): result

Status: record.

## Built

- `scripts/lib.mjs`: `siteData()` returns `index: await index()` beside what it returned before; nothing else changed.
- `site/pages.mjs`: `sitePagesFrom` takes `index` and throws without `index.items`. The entries the indexes list (Home, Components, Patterns, Blocks and shells, Tokens) are one per index item but the private ones: `name`, `summary`, `status` (`item.status ?? ''`, so the hard-coded `''` for patterns, blocks, shells and token groups is gone), `layer` from the item, `path` `/<layer>/<id>`, `kind` from the layer, the preview from `item.m` as before (a component's and a shell's example, a pattern's unless it is a dialog). The four `entries.push` lines in the per-layer loops are gone; stories still push their own (they are not in the index). Still pure.
- `scripts/site-check.mjs`:
  - `expected()` takes a component's head summary, index summary, status and preview from the manifest (`m.summary`, `m.status`, `m.example`), no longer from `data.catalog`; equal on the real tree. Taken under the brief's "if it could" clause (below); it never reads `data.index`.
  - `heavySite()` passes an index to `sitePagesFrom`: `data.index.items` with 30 copies of `ui-select`'s item spliced after the last component, each with the clone's key, id, name, summary and manifest.
  - Four fixtures in the "page rules catch each fault" line, each a page set built by `sitePagesFrom` from `data` with one index item edited, checked by `siteProblems(html, data)`, the expectation untouched: `ui-button`'s summary wrong; `ui-button`'s status `deprecated`; `pattern-dialog` with status `stable` (the line the contract changed); `pattern-dialog` relabelled layer `blocks`.

## What site-check reaches through the index

- `data.index` (from `siteData()`): `expected()` never reads it. Proof: with the fixtures' `siteProblems(html, data)` swapped to `siteProblems(html, d)` (the mutated index handed to the expectation too), all four still failed as wanted, so the line passed; restored, `cmp` equal.
- `data.catalog` is built by `catalog()` through `index()`, and `heavySite`'s `catalogFrom({ components })` through `indexFrom`. `catalogFrom` reads only `it.m` and `it.load`, never `it.summary`, `it.status`, `it.name` or `it.layer`. So a wrong value in those four fields, the ones the pages now take from the item, could not have made the check agree with a wrong page even before `expected()` changed; the change takes the remaining path (the catalog) out of the summary and status the index rows are checked against.
- `heavySite` reads `data.index.items` to build the generator's input (not an expectation): a pick, since the brief said "never".

## Proof

- Byte for byte: `npm run build` before the edits left `git status --short` with the orchestrator's files only (`docs/loops/stack/queue.json`, `.env.example`, the L-020 and L-021 folders). After, `npm run build` and `git diff --stat -- site/dist kit/catalog.json kit/catalog.md demo/dist jig/dist tokens` printed nothing.
- Red first, each fixture with its rule off: the cell compare skipped for `index*` tables, the summary and both `ui-button` status fixtures FAIL ("got none"); the row count also skipped, the layer fixture FAIL too; the "table no manifest calls for" rule off (`if (0 && …)`), the pattern status fixture FAIL. Each restored, `cmp` equal.
- The real mutation: `indexFrom` giving `ui-button` the summary "Something else.", then `npm run build` and `check --static`: "FAIL site: each page's tables equal their manifests / index row 2: [\"ui-button\",\"Something else.\",\"stable\"], expected [\"ui-button\",\"A button.\",\"stable\"]; /components index row 2 …" (without the rebuild only "is current" fails, since the lines read the built file). Restored, rebuilt; `git diff scripts/lib.mjs` holds no "Something else" and the generated diff is empty. It ran under `--static`, not `--only site`: the static lines are the same.
- Checks after the last code edit: `npm run build`, generated diff empty; `check --static` exit 0, 398 passes, 0 FAIL, 0 skip, 0 stale; `--only site` exit 0, 474 passes, 0 FAIL, 0 skip, the heavy fixture (75 components) passing in all three engines; `npm run check` exit 0, "all checks passed", 6,637 passes counted from the output (399 static, Chromium 2,080, Firefox 2,079, WebKit 2,079), 0 FAIL, 0 skip, 0 stale.

## Picks (not confirmed)

- `sitePagesFrom` throws without an index, rather than falling back to the per-layer code.
- `heavySite` builds its index from `data.index.items` and copies of `ui-select`'s item.
- `expected()` reads a component's summary, status and preview from the manifest.

## Found

- `expected()` still writes `status: ''` for patterns and token groups while the pages follow the item: once a manifest there carries a status (4d, Q22), the check fails falsely until it reads `r.status || ''` and `g.status || ''`.
- A wrong `it.m` on a component item reaches both the page and `expected()`'s tables through the shared catalog (Use, Settings, Events and the rest); that predates this layer. Mutating `it.m` is mutating the manifest object itself (the item holds the registry's manifest), so no index-only fault can do it.

## For site/CLAUDE.md (outside this layer's scope)

- The `pages.mjs` line: "sitePagesFrom(data): every route with its tables as data and its HTML; pure, called by scripts/lib.mjs; the indexes' entries (name, summary, status, layer) are the index's items (`indexFrom`), the pages themselves the manifests."
- Under Author, beside "the check derives every row a second time": "`scripts/site-check.mjs` never derives from the index: its rows come from the manifests, so a wrong index item fails the index tables."
