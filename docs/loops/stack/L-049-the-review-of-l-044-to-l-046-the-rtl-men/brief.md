# L-049: The review of L-044 to L-046: the rtl menu placed without a fallback; fixtures; three sentences

Status: record.

Why: a reviewer (fable, in a scratch clone at e2bffd3, 2026-11-25) failed L-044 on one regression and passed L-045 and L-046 with notes. Its findings, as measured (boxes are left, top, right, bottom; 1000 × 700, 14px, trigger 6px from the left edge, `dir="rtl"`):

1. **Blocking (L-044).** In WebKit, a submenu of a menu flushed to the viewport's left edge by `--ui-menu-flush` (`kit/components/menu/menu.css`, `ui-menu:dir(rtl):not(:state(end), :state(point))`) lands over its parent: parent [0, 95, 150, 165], submenu [51.6, 125, 171.6, 195]; Chromium and Firefox put the submenu at [150, 125, 270, 195]. The same at the bottom-left corner ([51.6, 630, 171.6, 700]). Cause (L-044's own finding): WebKit places a box anchored inside a popup that a `@position-try` fallback moved as if that popup were at its base place. The submenu's own CSS cannot mend it; the parent must reach its place without a fallback. The reviewer's suggestion: a measure at open. `kit/test/menu.test.js` (lines 521 to 526) exempts WebKit from this case; the exemption must go.
3. **Note (L-046).** `scripts/validate.mjs` `collect`: stopping at private-component tags, and skipping the attribute check on `shell-` tags, both leave the static check green. Add a fixture with a fault inside a private component and one with a stray attribute on a shell.
5. **Note (L-045).** `scripts/lib.mjs` (near line 370) says a keymap's rows never reach the catalog, but passing a block's or shell's `a11y` through whole put 4 `keymap` keys in `kit/catalog.json` with the static check green (components: 25, the same hole). Add `keymap` to the banned keys of the `keys()` walk, with a fixture.
6. **Sentence.** `kit/blocks/nav-menu/nav-menu.manifest.ts` `use` names the site's bar as navigation whose sections open panels; the bar holds plain links (`site/pages.mjs`). The reviewer's correction: "For a site's top navigation, as plain links or with sections that open panels of links: the site's bar (links only) and the demo's header."
7. **Sentence.** `kit/patterns/badge/badge.manifest.ts` note "A tag, a status and a count are all this pattern" contradicts its own new `avoid` and `span.tag`'s. The reviewer's correction: "A short status word or a number beside a name; on a ruled page a mono name is `span.tag`, an item's status `span.status` and a count `span.count`."

(Finding 2, a STATE sentence, and finding 4, template content, are done: the orchestrator's correction and L-047.)

Scope: `kit/core/popup.js`; `kit/components/{menu,menu-item,context-menu,menubar}`; `kit/test`; `kit/blocks/nav-menu`; `kit/patterns/badge`; `scripts/check.mjs`, `scripts/validate.mjs`, `scripts/lib.mjs`; `demo`, `site` only if their markup must follow. A file outside it: stop and report a plan defect.

## What to build

1. **Finding 1, at the root.** Under `:dir(rtl)` a menu (and the menubar's menus, and a context menu opened by key) reaches its place at the viewport's start edge without a `@position-try` fallback, so that whatever is anchored inside it is placed from where it really is in WebKit. One way: measure at the open (the menu's width against the room left of its trigger's right edge) and write the clamped inset, in the place `kit/core/popup.js` or `menu.js` already writes such values (as `openAt` does for a point); keep `flip-block` above where WebKit is right, or measure that too: probe it first (the reviewer measured the bottom-left corner wrong as well). Keep the ltr placement exactly as it is. Then remove the WebKit exemption in `kit/test/menu.test.js` so the end-edge and bottom-corner submenu cases run in all three engines, and show each red on the old code in WebKit.
2. **Findings 3 and 5.** The fixtures above, each red first on the mutation the reviewer ran.
3. **Findings 6 and 7.** The sentences, as the reviewer wrote them unless the page says otherwise.
4. **Records.** `kit/core/popup.js`'s header, the menu manifest's WebKit sentence (line 118) and any guide that names the gap: true after the fix.

## Proof

- Each test and fixture red first; say which mutation.
- `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count and any `skip` or `stale`.
- Screenshots of the rtl menu with its submenu at the left edge and at the bottom-left corner, in WebKit and one other engine; read them.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: what changed, picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
