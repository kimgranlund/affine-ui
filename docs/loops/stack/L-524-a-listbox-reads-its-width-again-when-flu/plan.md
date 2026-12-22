# L-524: plan

Status: record.

**Fault.** The nightly check of 2026-12-22 (issue 92) failed "ui-listbox without the tokens lays out as with them at 16px" once in WebKit, with `flush` set after the mount: 226.8px wide with the tokens, 292.8px without. Run alone it passed.
It is a real fault with a timing face. The listbox measures its width (`fit`) at the mount and again when its size changes; a change of `flush` changes the padding and so the width, but starts no read by itself. It was read only when the height changed with it, a frame later. The check waits three tasks, not a frame, so whether each of its two pages had read again was a race: usually neither had, and the two were wrong alike.
At a height the page sets, no read ever came, and the width stayed wrong. It shows where a row starts with an icon; a row of text alone has one width in both.

**Approach.** `flush` joins the attributes whose change starts a read, which is then a microtask after the change, before any frame. The check is right as it is.

**Steps.** 1. A test in `kit/test/listbox.test.js`, red first in Chromium, at a height the page sets. 2. `listbox.js`.
