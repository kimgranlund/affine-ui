# L-202: D117: the composer's bar takes default-size buttons

Status: record.

Asked, in these words: "these feel excessively small"

Scope: `kit/blocks/composer`, `kit/test/block-composer.test.js`, `demo`.

## What to build (D117 in docs/decisions.md)

The composer's bar buttons (add, model, effort, dictate, voice, send) take the default size, md (H tall), instead of `size="sm"` (one slot): in `kit/blocks/composer/composer.manifest.ts`'s examples, `composer.js` if it creates any, `composer.css` if it sizes the bar for sm, and `demo/index.html`'s `#composer-demo`. The caret in the model button keeps its small icon. The effort panel's Reset button stays sm (it is inside a popover row). Keep the bar's gaps and the textarea's insets on the kit's rules; check the bar's height and the composer's at 10, 14 and 22px and that nothing overlaps or wraps at the demo's width and at 380px. A test reading the bar buttons' heights (H), red before. Update `kit/CLAUDE.md`-required records only within scope; note the news sentence in result.md (breaking for a page: the bar is taller).
Gate: `node scripts/stack.mjs done L-202 --only block-composer`. Another builder works on L-201 at the same time (listbox, menu, kit/test/flush.test.js, scripts/check.mjs, tokens/control/control.manifest.ts): do not touch those; if its uncommitted files make the gate refuse, wait and retry. Do not batch, publish, or write `docs/STATE.md`, `docs/decisions.md` or a registry. Never open, read or grep `.env` or `.env.example`.
