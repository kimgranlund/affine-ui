# L-408: the select and combobox gaps, re-measured since L-394

Status: done (2026-12-14, cloud session, Linux, three engines).

The cloud queue's item 7 named three gaps stated before L-394. Each was re-measured first with `node scripts/check.mjs --only select-popup` (exit 0, 1,232 passes in Chromium, Firefox and WebKit).

- **A box off the left edge** (L-386's gap): held. `kit/test/select-popup.test.js`, "a box partly off the left edge has its list held inside the viewport", and the invariant table's "left edge" spot pass for select and combobox, ltr and rtl, in three engines. `side.js` (L-394) clamps the list inside the viewport.
- **A CSS `zoom` ancestor** (the Known gap "placement is wrong under an ancestor with CSS `zoom`"): held. "under an ancestor zoom of 2" and "of 0.5", and the open list's "an ancestor's zoom set" case, pass in three engines.
- **Firefox at root zoom 2** (L-383's gap, every anchored popup over its box): held for placement. "under a root zoom of 2" and "of 0.5" pass in Firefox: the list is off its box and inside the viewport.

What remains is not placement. Under `html { zoom: 2 }` Firefox lays a `ui-select` 86px tall (computed) where Chromium and WebKit lay it 30px, and so every length derived from `--F`. The cause is the engine, with no kit code in it: `repro.html` here registers `--F` as a `<length>` (as `tokens/tokens.geometry.css` does), sets `--F: 1em` and `height: calc(4 * var(--F) - 26px)` at 14px. Read by `getComputedStyle`:

| Engine | no zoom | `html { zoom: 2 }`, registered `--F` | unregistered `--G` |
|---|---|---|---|
| Chromium | 30px | 30px | 30px |
| Firefox | 30px | 86px | 30px |
| WebKit | 30px | 30px | 30px |

Firefox applies the zoom to the registered length once more when it is substituted (86 = 4 × 28 − 26). The registration is load-bearing (`--F` resolves to px on its scope, `docs/model.md`), so the kit keeps it; a page that sets CSS `zoom` on the root in Firefox gets doubled lengths until the engine is fixed. Browser zoom (Ctrl +) is not CSS `zoom` and is not affected. A Firefox bug report with `repro.html` is the user's to file.
