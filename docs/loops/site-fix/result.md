# site-fix result

1. Own-folder request: `open()` allows only the page's own URL (hash dropped), the answered icon and font hosts and data:. Red: `<link href="../site.css">` in site/index.html, rebuilt: the load line and the hash line fail in three engines.
2. Hash that is no route: `route(false, true)` in site/site.js; the first call shows Home. New line per engine opens `#p2` and `#/nowhere`. Red: first-call flag removed: fails in three engines.
3. `pageProblems` and the `expected()` page data in scripts/site-check.mjs hold, per route: title, kicker, h1, head summary, Use part, Notes, which example each specimen shows at which size, the grid cells, the Home index links, every `#/` link. Seven fixtures plus seven real generator breaks in site/pages.mjs (summary from use, Use dropped, another example, index link `#/nowhere`, kicker without kinds, notes dropped, every title X): each turned `parts` red, then restored.
4. Heavy fixture: the registry plus 30 clones; counts read from the fixture (51 components now).
5. Missing site.html or button page: FAIL lines, no throw (guard before the fixtures). Red: site.html deleted: four static FAILs and the browser FAILs.
6. `assetProblems`: each element's and recipe's stylesheet text and each tag's `"tag"` in the entry script. Red: ui-button filtered from `siteAssets`: the line fails.
Sentences: site/CLAUDE.md lines 3 and 17, site-check.mjs header, two pass texts in check.mjs.
Not held to a manifest: markup around the parts, site.css, part order; "is current" only.
