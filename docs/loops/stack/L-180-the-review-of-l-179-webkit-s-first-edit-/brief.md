# L-180: The review of L-179: WebKit's first edit after an erase, the unheld phantom lines

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `kit/components/text-field`, `kit/components/textarea`, `kit/components/combobox`, `kit/test`, `docs/loops/stack`.

## What to fix (the review of L-179, 2026-12-04, at 82b8881c)

1. **Blocking regression, WebKit.** `ui-textarea > [data-part="text"][data-phantom] { white-space: normal; }` (text-field.css:26) shapes the first edit after an erase that leaves the phantom "\n" (`data-phantom="collapsed"`): a pasted "one\ntwo" becomes "onetwo\n", a typed space becomes U+00A0, Enter then "x" gives "\nx\n" with the box 2.33 lines where 1.67. The same wrong text in `.value` and `FormData`. Erase paths that reach it: Enter Backspace; "hello" Enter Backspace, select all, Delete; Shift+Enter Backspace; "a" Enter Backspace Backspace; Enter Enter Backspace Backspace; Enter ArrowUp Delete. At 3c002c28 and a7c2c189 every one of these gave the right value. The rule cannot simply be deleted: without it WebKit paints the rtl caret at the far left (x 1..2, where the start is ~151) after Enter Backspace. Find a way that keeps the caret at the start under rtl in WebKit and lets the first edit (paste of multi-line text, a space, Enter, a letter) give exactly the value it gave at a7c2c189. Options to weigh (your pick, say why): drop `white-space: normal` the moment the user edits again (e.g. on `beforeinput`, before WebKit applies the edit); a different way of placing the caret; or removing the phantom "\n" through an edit WebKit puts on its undo stack. Keep Chromium's Undo (L-179's test) green.
2. **Tests that could not fail.** Each of these mutations left `kit/test/caret-placeholder.test.js` green in three engines; add assertions so each goes red in at least one engine: `#sync`'s removal of `data-phantom` (text-field.js ~371); the handler's `else part.removeAttribute('data-phantom')` (~597); the `collapsed` value (~596); the `white-space` rule (or whatever replaces it). Add a test that drives, as the first edit after each erase path above, a multi-line paste, a space then "hi", and Enter then "x", reading `.value` (and FormData) against the values above; it must be red on 82b8881c's files in WebKit.
3. **False sentences.** The comment at text-field.js ~587 ("a lone `<br>` (WebKit)") and the test's at caret-placeholder.test.js ~121 ("a `<br>` in Firefox and WebKit"): Chromium, Firefox and WebKit all leave a lone `<br>`.

Evidence and probes from the review: `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/review-L-179-scratch/` (`probe1.mjs`..`probe4.mjs`, `probe2-webkit.txt`, `mutations.txt`, `mutate.py`).
