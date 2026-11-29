# L-092 group 6: the site's two WebKit-only lines

Status: record.

## 1. "webkit: site loads every page clean" (8 requested blob: URLs)

Cause: `/patterns/video`. Its specimen is a `<video class="video" controls>`; WebKit draws the native controls' icons as images from `blob:` URLs (14 image requests at 1280px in a probe). Not ui-image, not a data: URL. Nothing in site/ or the kit asks for them.
Fix: `scripts/site-check.mjs` line 1593, `allowedFor`: `blob:` is in memory, never the network, so it is allowed beside `data:`. (One line; the file is the site's line, outside site/ but the only place the rule lives.)

## 2. "webkit: from 1280px up no specimen is wider than the whole line" (/materials)

Cause: the flush relief's specimen is the input's first example, `placeholder="Work email"`, in a text box 71px wide inside the Materials strip; the placeholder (a `::before` in `ui-input > [data-part=text]`, `overflow: hidden`, `white-space: pre`) is 73px in WebKit's font, so `scrollWidth - clientWidth` = 2 on the text part, which the fit walk reads as 2px more than it shows. The kit is right (it clips a placeholder); the specimen's text is too long for its cell.
Fix (site/copy.mjs, `RELIEF_SPECIMENS.flush`): `attrs: { placeholder: 'Email' }`. The Relief table's "Shown by" cell then reads `ui-input placeholder="Email"` (the check derives it from the same input).

## 3. The check's own model

`styled` in `scripts/site-check.mjs` (line 112) appended an attribute even when the example already had it, so the expected markup of the flush specimen held `placeholder` twice. It now replaces an existing attribute of that name (`style` is still appended).

## Check

`node scripts/check.mjs --only site` (all three engines): 563 pass, 0 FAIL, 0 skip. Both WebKit lines pass; `stale` lines are the registry's and not mine.
