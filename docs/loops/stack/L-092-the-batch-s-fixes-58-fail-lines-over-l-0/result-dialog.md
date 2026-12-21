# L-092 group 1: block-dialog

Status: record.

Edited: `kit/blocks/dialog/dialog.js`, `kit/test/block-dialog.test.js`.

- Geometry at 10px, a test fixture was wrong: the close part was the text "X", so at 10px its button was 21px wide, wider than the H square the head's room is made for. It is now `<ui-icon name="x">`, as the manifest says (a quiet icon button).
- Action of `form method="dialog"` and its held Enter, a test fixture was wrong: the fixture's `submit` listener on the outer wrapper called `preventDefault()` on the dialog form's own submit, which stops the dialog closing. It now ignores a `method="dialog"` form.
- Open attribute, closed with focus inside: a code fault. Chromium moves focus to the body when the dialog closes, before `#finish` ran, so `dialog.contains(activeElement)` was false. The block now remembers focus was last inside (`focusin`) and gives the trigger focus when focus is on the body (or nowhere) and was inside.
- Roles named and owned (Chromium only): not fixed here. After the Enter and Space rows the modal is still open and the trigger behind it is a `ui-button` Chromium's tree ignores. The cause is `shown()` in `kit/test/conformance.js`, which skips `[aria-hidden]` and `[inert]` but not an element outside an open modal dialog (STATE's note on `roles()`). Fix there: also skip an element when the host holds an open `:modal` element that does not contain it.

Check: `node scripts/check.mjs --only block-dialog`: every block-dialog line passes in three engines except Chromium's "roles are named and owned". Other FAIL: a site line (/materials specimen), not this group.
