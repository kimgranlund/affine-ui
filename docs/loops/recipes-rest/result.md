# recipes-rest: result

Eight recipes in `kit/recipes/`, each `<id>.css`, `<id>.manifest.ts`, `kit/test/recipe-<id>.test.js`; the alert dialog is a second example on the dialog recipe. Every length is a token or follows from one; every colour is one of the 11 roles. No new number.

| Recipe | Selector | Parts | Tokens behind them |
|---|---|---|---|
| alert | `div.alert` (`role` alert or status; `data-tone="bad"`) | icon, body > heading, description | surface-padding, surface-radius, gutter, border, text-title, line-title; bench, line, ink, muted, bad |
| breadcrumb | `nav.breadcrumb` | `ol` of `li` > `a`; `aria-current="page"` | gutter, focus-ring; muted, ink, edge |
| pagination | `nav.pagination` | `ul` of `li` > `a`, `button`, `span` | control-height, control-radius, text-edge, gutter, border; ink, track, edge, muted |
| item | `div.item` | media, content > title, description, actions | margin, text-edge, gutter, control-radius, text-label, line-label, line-body, row-gap; bench, line, ink, muted |
| empty | `div.empty` | media, heading, description, actions | dialog-padding, surface-padding, surface-radius, row-gap, text-title, line-title; bench, line, ink, muted |
| form | `form.form` | fields, error, actions | group-gap, row-gap; bad |
| skeleton | `div.skeleton` (`data-shape="circle"`) | none; no motion | line-body, control-radius, control-height; track |
| drawer | `dialog.drawer`, inline-end edge | heading, description, body, actions | dialog-padding, surface-padding, page-margin, border, row-gap; bench, edge, ink, muted |
| alert dialog | `dialog.dialog[role=alertdialog]` | as the dialog; `autofocus` on Cancel | none new |

## Check

- `npm run check:static`: no FAIL line; only the two "stale" lines for the published pages.
- `node scripts/check.mjs --only recipe-alert,recipe-breadcrumb,recipe-pagination,recipe-item,recipe-empty,recipe-form,recipe-skeleton,recipe-drawer`: exit 0, no skip line. 50 `recipe ...` lines per engine in Chromium, Firefox and WebKit (geometry at 10, 14 and 22px, both colour schemes, public properties set on an ancestor, the headless line), and one `alert dialog` line each.
- Red once: one fault in each stylesheet (1px added to a gap, height or inset), all eight failing in Chromium with the lines such as `skeleton ... bar height: expected 20, got 21` and `drawer ... flush with the inline-end edge: expected 1280, got 1279`. The breadcrumb's separator margin was not caught at first (the assertion was loose); I tightened it, and it then failed as `separator to link: expected 5, got 6`. All restored.

## Plan defects

- A recipe manifest has no `examples`, `rules` or `counterExamples`: `RecipeManifest` (`kit/manifest.ts`) has `example` only, and `check` validates only that. So "examples pass the validator, the counter-example fails for its rule alone" is proved for the one `example` of each (the schema line, green) and not at all for a counter-example. The alert dialog is an `examples` entry as asked (read by nothing in `check`); I validated it by hand with `validate()` (no errors).
- The alert dialog's focus test sits in `recipe-alert.test.js` (`recipe-dialog.test.js` is not mine): focus lands on Cancel via `autofocus` on `ui-button`, in three engines.

## Built without (the user's)

- Status colours (success, warning, info): the alert has neutral and `bad` only.
- Motion: no skeleton shimmer, no drawer slide.
- A drawer width: `max-content`, capped by `--recipe-drawer-inset` (`--page-margin`).
- A disabled look for pagination beyond the muted colour (no opacity).

## Picked, not confirmed

- Elements: `div` for alert, item, empty, skeleton; `nav` for breadcrumb and pagination; `form` for form.
- The drawer sits on the inline-end edge only, square, with a border on its inline-start edge; its padding is `--dialog-padding` from each outer edge.
- Weight 600 for headings, the current breadcrumb and an item title (as the dialog's).
- A current pagination item: track background and edge border.
- Item row: a `ui-button` in its actions makes it taller than a control height.
- `--recipe-item-title-line-height` exists because a `.scope` does not reset the inherited line height.
