# gap-jig: the result

The jig's recorded faults from `docs/STATE.md`, "Known gaps". Tests are in `kit/test/block-jig.test.js`; no manifest, API or shared file changed. Each new test was run on the old code first (Chromium, Firefox and WebKit, `node scripts/check.mjs --only block-jig`).

## Items

1. **A tab change added a history entry: done.** `gotoTab` in `kit/blocks/jig/jig.js` uses `history.replaceState` with the whole address; `hashchange` still follows Back and Forward. In a `srcdoc` frame, as the site's Tune loads the jig, a bare `#tab` resolves against the parent page and is refused, so the chosen tab was lost on a reconnect.
   - Test: "a jig tab change adds no history entry: two changes call no pushState and fire no hashchange, and the hash names the tab". It spies instead of reading `history.length`, which stops at 50. Red on HEAD's `gotoTab` in three engines: 2 `hashchange` events.
   - Test: "a jig in a srcdoc frame, as the site's Tune loads it, keeps the chosen tab across a reconnect". Red on the first fix (bare `#tab`) in three engines: `control` and an empty hash after the reconnect.
2. **Opening wrote `jig-collapsed=0`: done.** Only a press writes the key; opening only applies what is stored. Test: "opening the jig leaves jig-collapsed out of storage; a press writes it, and a stored 1 opens collapsed". Red: `"0"` in storage after opening.
3. **The jig's `:focus-visible` overrode every kit ring: done.** The rule in `jig/jig.src.html` is in `@layer base`, named before the cascade layer `kit`, and reads `--color-focus-ring` at offset 0 (D66). Test: "on the jig page a kit button and a native control draw the kit focus ring, at no offset". Red: the accent at 2px offset on `#jig-collapse`.
4. **The jig's own copy of the role classes: not done, outside this lane's files.** The jig inlines only the first stylesheet of each token group (`scoped()` in `scripts/build/tokens.mjs`), so `tokens/type/type-roles.css` is not in `jig/dist/jig.html` and the copy in `jig.src.html` is the only source of `.ty` and `.t-*` there. Deleting it alone would break the Type tab.
   What it needs: a mark in `jig.src.html` that `jigHtml()` (`scripts/build/pages.mjs`) fills with `tokens/type/type-roles.css`, then the copy removed. The copy's rules are under `.host` and the file's are not, and the copy has no `.t-kicker` size or `.t-code` and no `--color-strong` on headings, so the Type tab and the canvas need screenshots when it is done.
5. **The two `preconnect` hints: done, removed.** D24 names the jig's Google Fonts stylesheet link, which stays; neither it nor `jig/CONTEXT.md` decides the hints. Test: "the built jig hints no preconnect, and still links its faces". Red: 2 links.

## After the fixes

`node scripts/check.mjs --only block-jig,pages`: exit 0, 1,115 pass lines, no FAIL and no skip (a partial run, not the gate). `npm run check:static`: exit 0. `check` prints `stale` for the published pages, as expected after a source change.

The offset 0 on the jig's own elements is the builder's pick (D66). The site's checks were not run. Seen in Chromium at 1280px: the Hide button and the Fine tuning summary draw the kit's ring at no offset; on the summary it sits against the text.
