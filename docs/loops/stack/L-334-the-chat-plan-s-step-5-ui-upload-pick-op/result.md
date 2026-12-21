# L-334 result: ui-upload pick()

Built: `pick()` on `UIUpload` (clicks the hidden input; false while disabled, true otherwise; the button's click handler now calls it), a behaviour line in the manifest, one test.

Proof: `node scripts/stack.mjs test L-334 --only upload,pages`: green, 750 passes; WebKit owed (screen locked).

Mutations, in a snapshot copy (`check.mjs --only upload`):
- Disabled guard removed from pick(): the new test red in Chromium and Firefox ("pick() says false: expected [1,[false]], got [1,[true]]"); WebKit not run (locked).
- The input's click removed: the new test and the existing button-click test red in Chromium and Firefox; WebKit not run.

Real picker: the suite cannot see Playwright's `filechooser` (`window.drive` has no such step and `scripts/` is outside this scope), so the suite asserts the hidden input's click with user activation, as the button test does. A scratch Playwright script (scratchpad L-334/fc.mjs) clicking a `ui-menu-item` with a hidden ui-upload saw a `filechooser` event in Chromium, Firefox and WebKit (headless), isMultiple true, files landing as beforechange, input, change; disabled: none. To put that in the suite, `drive` needs a filechooser step (scripts/check/browser.mjs).
