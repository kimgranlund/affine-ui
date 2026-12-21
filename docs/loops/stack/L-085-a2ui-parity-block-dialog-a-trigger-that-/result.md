# L-085: result

Status: record.

`block-dialog`: a trigger the person sees and a `dialog.dialog` that opens over the page, modal, through `openDialog`, when the trigger is pressed (A2UI v1.0 basic catalog, Modal). Built, not checked: the user said to keep all testing for one batch at the end ("complete all the mentioned tasks save all the testing until the end and do it as one batch").

## Built

- `kit/blocks/dialog/`: `dialog.js` (`BlockDialog`), `dialog.define.js`, `dialog.css`, `dialog.manifest.ts`, with a keymap of five rows over four `keys` lines.
- `kit/blocks/registry.ts`: the entry, after `block-nav-menu`.
- `kit/test/block-dialog.test.js`, listed in `kit/test/suite.js` after `block-nav-menu`. It has a test named "geometry at 10, 14 and 22px" that covers both modes, plus behaviour tests: `aria-haspopup`, trigger clicks (a `ui-button`, a native button inside a form, an `aria-disabled` one), Enter and Escape, the close part, the backdrop, a `form method="dialog"` action, `open()` and `close()`, a held Enter, and a dialog opened by its `open` attribute.
- `demo/index.html`: a "Dialog block" card in Overlays, and the block's CSS linked last. `demo/demo.js`: its define import.

## Checks not run (the user's word: one batch at the end)

`npm run check:static`, `node scripts/check.mjs --only block-dialog,pages,site` and the full check were not run. No mutation was run, no test was run, and no screenshot was taken or read. No test has a red-then-green proof. Only `npm run build` ran: it exited 0, and `kit/catalog.md`, the site and the built demo all hold `block-dialog`.

## Picks, not confirmed, with the A2UI property each answers

| Pick | A2UI |
|---|---|
| The tag `block-dialog` | Modal |
| The `trigger` part: any element, a direct child; it gets `aria-haspopup="dialog"`; its click is cancelled so it submits nothing; a disabled one (`disabled` or `aria-disabled="true"`) opens nothing | `trigger` |
| The `dialog` part: a `dialog.dialog`, a direct child, holding the content | `content` |
| The `close` part: optional, a direct child of the dialog, placed in the top end corner and centred on the heading's first line (`--block-dialog-close-top`, P − B + (L − H) / 2); the head leaves it (L + H) / 2 + M at its end (`--block-dialog-close-room`) | "an X button" |
| Closes by Escape and the backdrop (the browser and `openDialog`), by a `form method="dialog"`, and by the close part | "a mechanism to close": X, backdrop (no swipe to dismiss) |
| The sheet below `--block-dialog-sheet-below`, the content measure 44F (616px at 14px text), compared with `100vw` by a clamp switch, as `shell-app` and the sheet pattern use, with no media query | "Mobile UIs: a bottom sheet" |
| The sheet: the viewport's full width, flush on the bottom, round top corners, square bottom corners, a border only at the top, at most the viewport less one `--page-margin` tall | the same |
| The centred dialog is placed by `top: 50%` and `translate: 0 -50%`, not by the pattern's `margin: auto`, so one pair of declarations also places the sheet | "Desktop UIs: centered popup" |
| Only a `:modal` dialog is placed this way: one opened by its `open` attribute stays as the pattern draws it | none |
| No props and no events; state `open` | none |
| Focus goes back to the opener, or to the trigger that was clicked (copied from `block-command`) | none |
| A held Enter that opens or closes the dialog (trigger, close part, or an action) cancels every Enter keydown in the document until its keyup. The block's own mechanism, not `block-command`'s: it records an Enter's keydown in the document's capture and arms the hold in `open()`, `close()` and on the dialog's `close` event | none |
| The demo card's wording, the "Invite" trigger with the `globe` icon, and its date and version (28 Nov 2026, 0.35.0) | none |

## Found

- **The drawer pattern cannot be the bottom sheet as the brief words it.** `dialog.drawer` sits on the inline-end edge at full height and has no bottom placement, and a `<dialog>` carries only one pattern's class. The block therefore draws the sheet itself from the dialog pattern's box, under `:modal`, in its own stylesheet. `drawer` is in `uses.patterns` as the brief asks, and because its script is also `kit/core/dialog.js`, which the block bundles. No rule of `drawer.css` styles the block's dialog.
- **No `kit/choices.ts` entry.** `check` holds every option's `use` to a `ui-` tag or "a native <…>", so a block cannot be an option. The relation to `ui-popover` is in the manifest instead: an `avoid` whose `instead` is `ui-popover` (allowed for a layer), and a note. A second `avoid` points at `dialog.dialog` for a page that opens a dialog from its own script.
- **No "Recent builds" card.** `demo/CLAUDE.md` says to add one and drop the oldest. Four other builders were editing the same page at the same time, so I added the card only to Overlays. The orchestrator can add a Recent builds card later.
- **`kit/test/index.html` was not edited.** The test loads its own CSS, and the page already links the button and icon CSS.
- **The sheet assumes horizontal writing.** It uses `translate` on the y axis, so a vertical `writing-mode` is not handled.
- **A narrow band at the breakpoint.** Where 100vw is within a fraction of a pixel of the breakpoint, the clamp switch gives a place between centred and sheet, as at `shell-app`'s breakpoint.
- **Not built: A2UI's swipe to dismiss.**
- **The Tab line of `keys` has no keymap row.** Tab inside a modal dialog is the browser's; a block need not have a row for every line.
- **Risks no check has tested:** the four `:modal`-only placement rules are reached only by the `open` state's drive (Enter on the trigger), so the reach and headless lines see the dialog closed or open by attribute; whether `translate` and `inset-block` clamps resolve alike in Firefox and WebKit is not measured; `Space` as a keymap key name follows other manifests' rows.
- **Nothing was looked at.** No page was opened, in the preview pane or in any engine.
