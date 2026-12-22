# gap-text: five recorded faults in the catalog and site text

Status: built, not gated. Engines: Chromium, Firefox, WebKit.

## Items

1. **"Sits only inside": done.** `scripts/build/catalog-text.mjs` printed one "only inside" line per `within` entry. The places are alternatives (`scripts/validate.mjs`), so they are now one line joined by "or".
   Test: a catalog line in `scripts/check/generated.mjs`. Red on the old code (`npm run check:static`): `ui-option` with three lines, `ui-menu-item` with two. Green after.
2. **Pattern pages' rules: done.** `site/pages.mjs` gave a pattern `rules: []`. Pattern pages print no counter-examples, so they now list every rule (dialog, table, breadcrumb, pagination, empty, drawer, toast).
   Test: `expected()` in `scripts/site-check.mjs`. Red before the source change: seven "no Rules part". Green in `--only site`.
   Seen: `/patterns/dialog` at 1280 and 390 in Chromium, the Rules part reads as on a component page.
3. **Index mode switch loses focus: done.** `block-index` emptied the preview and cloned the template again. It now moves the specimen's own nodes, so focus and state stay; focus on a caption link goes to the row.
   Tests: two in `kit/test/block-index.test.js`. Red in three engines, green in three (`--only block-index`).
4. **Key rows with setup presses: done for what the sentence can decide.** A press before a row's last one that its sentence does not name is left out, when the sentence names at least one of the row's presses.
   Changed rows: `ui-select` (with multiple, "Down"), `ui-toggle-group` ("Right"), `ui-calendar` ("Right").
   Test: the twin in `scripts/site-check.mjs`. Red on those three rows, green in `--only site`.
   Not done: the splitter's two rows still list a last press that proves nothing moves ("Down" in the horizontal row, "Right" in the vertical). It is no setup press, and only the manifest can tell it apart.
5. **CDN icon request: already done.** `site/site.js` turns the icon source off, and the site's load line fails on any request and on a blank `ui-icon` (green in three engines).
   Probe in Chromium on the built site: a planted unregistered icon made no request and drew blank; a registered one drew.

Left: the filter ranking (it needs the user).

## Found

- The "Must sit in" column of the catalog's table still joins `within` places with "; ", which also joins the `needs` ("under …"). Not changed.
- `node scripts/touched.mjs loop/next` maps this lane to the full check (no name covers `catalog-text.mjs`, `generated.mjs`, `site-check.mjs`, or the untracked `node_modules` link). Only its `--dry` was run: the full check is the gate's.
- Picks, not confirmed: pattern pages list every rule (they do not print counter-examples); a mode switch moves the specimen's nodes, so its elements disconnect and reconnect; focus on a caption link goes to the row; the key rule keeps the last press and the named ones.
- Item 4's recorded example does not reproduce: `ui-select`'s first row is the "Closed" sentence, where Down is a key. Its fourth row changed.
- Now behind, outside this lane's files: the Author line on Keys in `site/CONTEXT.md`; the mode switch in `kit/blocks/index/index.manifest.ts` does not say focus and state are kept (manifest words are not this lane's). `docs/STATE.md`'s gaps for items 1 to 5 are for the orchestrator to fold.
- The catalog's test is in `scripts/check/generated.mjs`, a file the brief did not name.
- Screenshots: `docs/loops/gap-text/shots/` in the main checkout.

## Red on the old code

Item 1, `npm run check:static`:

```
FAIL  kit/catalog.md: each component with a `within` says it in one line, its places joined by "or" (5 components)
        ui-option: - Sits only inside `ui-select > [data-part=list]`. - Sits only inside `ui-listbox`. - Sits only inside `ui-combobox > [data-part=list]`.; ui-menu-item: - Sits only inside `ui-menu`. - Sits only inside `ui-menubar`.: the Inside list in scripts/build/catalog-text.mjs
```

Items 2 and 4: the same run failed `site: each page's tables equal their manifests` and `site: each page's title, h1, ...`. Their sentences, from `siteProblems` on the built site before the source change (cut at 200 characters):

```
tables 3
  /components/select keys row 4: ["Down / Enter / Space / Alt+Up / Tab","With multiple: Enter or Space toggles the active option and the list stays open; Alt+Up closes it, and Tab closes it and, expecte
  /components/toggle-group keys row 2: ["Space / Right / Enter","Space or Enter presses the focused button: in single mode it alone is pressed, and pressing it again releases it; in multiple mode it , e
  /components/calendar keys row 6: ["Enter / Right / Escape","With range, the first Enter or Space starts the range and the second ends it; Escape between the two drops the start"], expected ["Enter / E
parts 7
  /patterns/dialog: no Rules part
  /patterns/table: no Rules part
  /patterns/breadcrumb: no Rules part
  /patterns/pagination: no Rules part
  /patterns/empty: no Rules part
  /patterns/drawer: no Rules part
  /patterns/toast: no Rules part
```

Item 3, `--only block-index`, the same two lines in Firefox and WebKit:

```
FAIL  chromium: block-index: a switch between the stage and the floating preview keeps focus on the control inside the specimen, and its state, both ways
        at 300px: expected [[true,true,"bi-r-switch"],true,true,true], got [[true,true,"bi-r-switch"],false,false,true]
FAIL  chromium: block-index: focus on a link in the stage's caption goes to its row when the stage goes, since the floating preview holds no caption
        on the row: expected "#bi-select", got "body"
```

## Runs on the finished tree

- `npm run build`: exit 0.
- `npm run check:static`: a first run was killed (exit 143, no FAIL line); the rerun exit 0, "all checks passed", six `stale` lines, no `skip`. It ran before this file's last lines were added.
- `--only block-index` and `--only site`: green in three engines, partial runs, not the gate.
