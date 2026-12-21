# L-283 result

Status: record.

## What changed
- `scripts/check/browser.mjs` (a check section file; the line must live there: the conformance part is the only place that holds the manifests' keymaps in the browser). After each component's rows with CSS, the same rows run again with every stylesheet under `/kit/` disabled (`document.styleSheets`, `disabled = true`; the tokens stay, being the system and not a component's file), keys only (roles read `checkVisibility`, focus asks for an outline: both need CSS). New line per component, per engine: `<engine>: <tag> keys follow its keymap with no component stylesheet`. Fails if no kit sheet was found to turn off. Sheets come back on after each item.
- `README.md`: one sentence after "Browser support", claiming no more than the line proves.
- No component changed; no `kit/test` file (the keymaps are in the `.ts` manifests, which only the Node check reads).

## Exception list (`HEADLESS_EXCEPTIONS`)
- `ui-list`: it scrolls; list.css gives it overflow and a bounded box, so with no CSS nothing overflows and no key can scroll it. Red in all three engines without the exception (ArrowDown, ArrowUp, ArrowRight, ArrowLeft rows).
All other 26 components with a keymap (and their disabled rows) pass headless, Chromium, Firefox and WebKit (the screen was unlocked; WebKit ran in the copy).

## Mutation
In a copy, `kit/core/roving.js` ArrowRight made to need `getComputedStyle(root).display !== 'inline'`: `ui-tabs keys follow its keymap with no component stylesheet` FAIL in chromium, firefox, webkit; the with-CSS line stayed pass. Copy removed.

## Flag
The layer's declared scope lacks `scripts/check/browser.mjs`, so `stack.mjs snapshot`/`test` carry 0 paths and do not lay this edit over HEAD; add it to the scope before `done`. The full check was not run.
