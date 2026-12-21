# L-403: the Linux WebKit site-form fault

Status: done.

Stated as an engine bug, with a minimal repro (`repro.html` beside this file, also `FORM_BUBBLE_REPRO` in `scripts/site-check.mjs`). No kit code is in it.

- **The fault.** In WebKit on Linux (Playwright 1.65.1, WebKit 27.2, a 4 vCPU cloud VM), once `form.reportValidity()` has shown WebKit's validation bubble for a form-associated custom element whose anchor (the third argument of `ElementInternals.setValidity`) is a `contenteditable` (`plaintext-only` or `true`, inline-block or block), a click on the anchor and typing write nothing: `keydown` arrives, no `beforeinput`. After the press the selection sits in the host (`UI-INPUT:1` on the site), outside the editable part. Once the bubble hides (about 5 s, or when validity flips), typing goes in, but every character at the start: "me" becomes "em".
- **What types.** The same page in Chromium and Firefox; WebKit with `invalid` cancelled (no bubble), with no anchor, after `checkValidity()` (no bubble), with a script `focus()` and no report, and a native `<input required>`. Blur, Escape, a click elsewhere, a scroll and toggling `contenteditable` do not recover it.
- **The site.** The form sheet's line (a failed submit, then a click and typing) is the same fault; it stays a stated skip on Linux WebKit (D196), with its words now naming the engine fault.
- **The check.** A new WebKit-on-Linux line runs the repro and passes only while the fault reproduces; once WebKit types there it fails and says to drop `siteFormLine` from `statedLines`. Mutation: cancelling `invalid` in the repro turned it red ("it typed \"me\"").
- **Also fixed: the site walks' race.** Five site walks set `location.hash` and waited two frames; under load WebKit ran the frames before the router's `hashchange` task and the walk read the route before (two runs red on different pages: `/components/button`, `/components/switch`, `/blocks/index`, a specimen row at 1280px). Each now waits for `hashchange` (or skips the wait when the hash is already there); the next run was green.
- **Not done:** a WebKit bug report (bugs.webkit.org), the user's to file with `repro.html`; macOS WebKit not run here.
