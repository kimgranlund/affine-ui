# WebKit bug report (L-403): to file at bugs.webkit.org

Filed 2026-12-15 as https://bugs.webkit.org/show_bug.cgi?id=336176. Attach `repro.html` from this folder.

**Component:** WebKitGTK or WPE (Linux port). Seen only in Playwright's Linux WebKit build; check it once in a WebKitGTK MiniBrowser or Epiphany before filing, and name the port it shows in.

**Title:** [GTK/WPE] Typing into a contenteditable validation anchor of a form-associated custom element does nothing after reportValidity() shows the bubble

**Steps**

1. Open `repro.html`: a form-associated custom element `x-in` holds a `contenteditable="plaintext-only"` span and sets `ElementInternals.setValidity({ valueMissing: true }, 'Fill this in', span)`, with the span as the anchor.
2. Press Send, or run `document.querySelector('form').reportValidity()`. The validation bubble shows on the span.
3. Click the span and type `me`.

**Expected:** the span holds `me`.

**Actual:** nothing is written while the bubble shows: `keydown` fires and `beforeinput` does not, and the selection sits in the host element, outside the editable span. Once the bubble hides (about 5 s) typing goes in, but each character at the start: `me` becomes `em`. Blur, Escape, a click elsewhere, a scroll and toggling `contenteditable` do not recover it.

**Works:** the same page in Chromium and Firefox; WebKit on macOS (Playwright WebKit 27.2, checked 2026-12-14, types `me`); on Linux, with `invalid` cancelled (no bubble), with no anchor, after `checkValidity()`, after a script `focus()` with no report, and with a native `<input required>`.

**Seen with:** Playwright 1.65.1, WebKit 27.2, Ubuntu 24.04 on a 4 vCPU VM (2026-12-14).
