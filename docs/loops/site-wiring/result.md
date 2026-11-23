# site-wiring: the lane's result (L11 site wiring)

## What is wired, and how a page does the same
- **The trigger** (`site/index.html`) is `block-trigger` > `block-trigger-handle` + `div[data-part=panel][popover]`. `site.js` appends the handle's `ui-icon` after `registerIcons`, so the icon never asks the CDN.
- **The panel** holds three settings, stored as one JSON entry under `affine-ui-site` with storage in `try`:
  - Theme: a `ui-select` with system, light and dark.
  - Text size: a `ui-slider` 10 to 22 that writes the root font size.
  - Zoom: a `ui-slider` 50 to 200 that writes `--site-zoom`, which only `main#page .specimens { zoom }` reads.
- **The two dialogs** sit outside the panel. Opening one closes the panel; when it closes, focus goes to the handle (the trigger's own rule).
  - "Show everything" (`dialog.dialog.site-everything`): the first open clones Home's `block-index` from the `/` template, names it by the dialog's heading, and calls `openDialog`. A row's link closes the dialog, then sets the hash, so the router focuses the new page's h1.
  - "Tune" (`dialog.dialog.site-tune`): the jig is held escaped in `data-srcdoc` (`siteJig` in `scripts/lib.mjs`: `jigHtml()` without its Google Fonts links) and assigned to `srcdoc` on the first open. Escape inside the frame closes Tune. The site file grows from 0.82 MB to 1.14 MB.
- **The indexes.** Home and Components are each `block-index` > `ui-input[data-part=search]` + `table.index[data-part=table]` + `div.preview[popover=manual]` (`indexHtml` in `site/pages.mjs`).
  - Each row's first cell holds the link, the summary, a `template[data-part=preview]` of the entry's first example at 14px (ids get `-p<row>`), then a `ui-button[data-part=preview-button][tabindex=-1][size=sm]`.
  - Token groups, blocks and recipes on `dialog` have no preview.

## Picks beyond the plan
- `/components` is an index table in registry order, no longer a `ul.grid`: `block-index` wires a table only. The site no longer uses the grid recipe.
- The table's class is `index`, as the manifest example has it, not the result file's `index table`.
- "system" writes `data-theme` from `prefers-color-scheme` and follows it. The host's later `:root{color-scheme:light}` otherwise forced light on a dark system.
- The text size defaults to the tokens' root, 14px. The CDN icon source is off, so an unregistered icon is blank, and a new line fails on any blank named `ui-icon`.
- **The room beside the rows** (the coordinator's request). `block-index` gets `max-inline-size: max(100% − 9H − M, (sidebar + measure + 9H + M − 100%) · 999)`.
  - The table's least width is 43F to 52F, so the threshold is the shell's sidebar plus the measure; one measure alone was too narrow at 22px.
  - On Home it starts at a part of 1131px (a 1311px page) at 14px text, and 1907px (a 2279px page) at 22px. The modal starts at a 1251px page at 14px.
  - At 1200 or 1280px with 14px text, a preview folds under its row. After the fix lane, hover there opens nothing.

## What the site shows wrong in a block or recipe
- The `block-index` filter reads summaries. "sel" shows 8 rows, the first of them the Control token group, so the line takes several Downs to reach ui-select.
- At 380px with 22px text, a `ui-slider` in the trigger's panel runs past the panel's padding to its right edge (seen in Chromium).
- Once in Chromium, a preview opened after `scrollIntoView()` and then `focus()` folded where there was room. Not measured further.
- One WebKit run timed out on a 30 s click that never recurred. Each wiring line now has its own guard and 5 s clicks.

## Proof
- `npm run build` passes, `npm run check:static` passes, and `node scripts/check.mjs --only site` exits 0 with 318 pass lines and no FAIL, skip or stale.
- Each new line went red once on its own fault in Chromium, Firefox and WebKit. Faults: no storage key, a panel shadow, zoom not stored, a 150vw dialog, no hash write after the close, the preview hidden, `srcdoc` never set, no Escape listener in the frame, a CDN icon in the handle, no `max-inline-size`, "system" removing `data-theme`. The static fixtures cover a preview of another example and one without its button.

## Not done
- No line tests Tab into the modal: it waits for the fix lane's tab-stop fix. Escape inside a preview is not tested. No line asserts the modal search's focus ring is uncut; it was fixed by eye.
- The page still requests Google Fonts through `tokens/fonts.css`. `ui-select` under zoom was not looked at.
- Left for the orchestrator: publish, the registry row, the demo card, and `docs/page-structure.md`. `scripts/CLAUDE.md`'s site line still says "grid".
