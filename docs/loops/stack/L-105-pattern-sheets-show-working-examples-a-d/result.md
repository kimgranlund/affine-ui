# L-105: Pattern sheets show working examples: a dialog, drawer or toast opens, a form submits

Status: record.

The user: "make sure this and other patterns pages have actual functional examples". A pattern sheet's specimens now work as the pattern does on a page. Built in the main tree, uncommitted; the shots are in `shots/` (Chromium, 1280px).

## Built per pattern

Survey of the 23 patterns in `kit/patterns/registry.ts` on their sheets:

| Pattern | Before | Now |
|---|---|---|
| dialog | shown as code only (its example is `open`) | three live specimens (10, 14, 22px): a button opens a modal through `openDialog`; Escape, a backdrop click and Cancel close it, focus returns to the button; the alert dialog is a fourth, at 14px |
| drawer | code only | the same, the drawer opening at the inline end in the specimen's text size |
| toast | five specimens drawn `position: fixed`, piled in the viewport's corner | one button per example (neutral with Undo, critical with Retry, warning, success, information): `toast()` into one `section.toasts` the site holds; Undo and Dismiss work, a toast times out after 8s |
| form | submit navigated the sheet | the email is `required` in the manifest's example; an empty submit is stopped by the browser, a valid one shows a toast "Submitted email: …" and stays on the page |
| pagination | links to `#p1`, nothing moved | a page link or Next/Previous moves `aria-current`; Previous and Next are `aria-disabled` at the ends |
| table | sort marks, no sorting | a click or Enter/Space on a sortable heading sorts the rows (figures as numbers) and moves `aria-sort`; the headings become Tab stops at run time |
| empty | action did nothing | the action answers with a toast |
| item | action did nothing | the Download action answers with a toast naming the file |
| audio | a player with no source | a one-second tone as a `data:` URI, set by `site.js`, `preload="none"` so nothing is requested |
| alert, badge (L-104), breadcrumb, count, grid, kbd, separator, skeleton, status, tag | static by nature: nothing to operate (a breadcrumb or grid link leaves the page) | unchanged |
| video | no source | unchanged, see Left |
| sheet, index, preview, specimens, story | the site's own page patterns | not in scope, unchanged |

Files: `site/copy.mjs` (`operableMarkup`, `operableSpecimens`: the one input that names which patterns are operable and how a trigger is built), `site/pages.mjs` (pattern sheets use it; `data-opens` joins the ids `suffixIds` suffixes), `site/site.js` (delegated click, keydown and submit handlers on `#page`, `operable()`, `tone()`), `site/index.html` (the page's `section.toasts`), `kit/patterns/form/form.manifest.ts` (`required` on the email, both examples), `scripts/site-check.mjs` (the twin of the specimens in `expected()`, and eight browser lines in `siteWiring`).

Check lines (each red before: with the specimens left static the three overlay lines failed in Chromium with "no ui-button[data-opens] on the dialog sheet", the same on the drawer sheet, and "no ui-button[data-toast] on the toast sheet"):
- on the dialog and drawer sheets a specimen's trigger opens a modal dialog, and Escape, a click on the backdrop and Cancel each close it with focus back on the trigger;
- on the toast sheet a button fires `toast()` into the site's region (neutral and critical), and Dismiss removes a toast;
- one line each, new, for the form, pagination, table, empty, item and audio sheets.

## Picks, not confirmed

- The manifests' examples are unchanged (the headless and reach lines need an `open` dialog and a filled toast region), so the trigger is derived by the site: `data-opens`, `data-toast`, `data-toast-action`, `data-toast-tone` are the site's hooks, read by `site.js` and by no kit file. The brief preferred fixing the manifest; the catalog would otherwise teach attributes that nothing in the kit reads. The one manifest edit is `required` on the form's email, which is true of a sign-in form.
- `site/copy.mjs` is shared by the page generator and `scripts/site-check.mjs`, so the check's expected specimens are not a second, independent derivation for these three patterns; the browser lines are what prove them.
- A toast region is the page's, in the page's text size, so the toast sheet has one size (14px) where the others have three.
- Table headings are given `tabindex="0"` by script and no role: a sortable heading is a Tab stop and sorts on Enter and Space, with the browser's own focus ring and no "button" role (a `th` keeps its column header role).
- The form's result is a success toast naming the fields sent; the empty and item actions say "Build started." and "Downloading <file>.".
- A toast times out after 8s (5s for the empty and item answers, 6s for the form), so a visitor is not left with a pile.
- The audio tone: 440 Hz, 8-bit mono, 8 kHz, one second.

## Left

- `video`: no source file exists in the repo and no encoder is installed; a canvas recording is engine-dependent, so the player still draws controls over nothing.
- `breadcrumb` and `grid` links go to `#` anchors that are no route; the router ignores them.
- `site/CLAUDE.md` and `scripts/CLAUDE.md` do not yet say that a dialog, drawer and toast sheet are operable or name the new lines (outside this layer's scope).
- The toast's index preview (a row preview of `section.toasts`) still draws the static fixed region.
- A sortable heading has no `role="button"`; a screen reader reads a column header, not that it sorts.
- The last `node scripts/check.mjs --only site,pattern-dialog,pattern-drawer,pattern-toast,pattern-form` (three engines): all 27 new site lines pass, 9 in each of Chromium, Firefox and WebKit, and the pattern test files pass. Its FAIL lines are not this layer's: the stage line "a mouse resting on a row" in all three engines (L-101) and, in the static section, `/stories/nesting: a Rules part no manifest calls for`.
- Seen in the check run, not mine: failures in `site tables render as their model` and the stage line (L-101's files) and a `/stories/nesting` Rules part, all in the shared tree.
