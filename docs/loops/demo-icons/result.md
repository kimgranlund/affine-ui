# demo-icons: result

The published demo drew blank icons because its frame cannot fetch from cdn.jsdelivr.net, and `check` answered those requests itself.

## Changed
- `demo/icons.js` (new): registers the 18 icons the demo and the shell page name (Phosphor bold 2.1.1, path data copied from the fetched files) and calls `setIconSource(null)`. `demo/demo.js` and `demo/shell.js` import it first, so it runs before any define file connects an icon.
- `package.json`: `sideEffects` lists `./demo/icons.js`. Without it esbuild dropped the bare import from the built demo (first run: the built page requested every icon).
- `scripts/check.mjs`: the line "loads each icon once from the pinned source" is replaced by, per engine, "every ui-icon on the demo is drawn from the page's own icons, and none is requested" (live), the same for `demo/dist/demo.html` and for every other `demo/*.html`. The built demo's request rule no longer lets jsdelivr through.
- `demo/index.html`: `#hc-ada` takes the `.builds a` link colour (`--accent-11`, weight 500).
- `demo/CLAUDE.md`: the file listed, one Author sentence.

## Pick
The CDN is off (as in the site), not kept as a fallback: a name nobody registered then draws blank and fails `check`, where a fallback would fetch silently and the stand-in route would hide it. D21 stands for the kit's default.

## Red proofs
- Removed `plus` and `gear` from `icons.js`: FAIL in all three engines, live demo and built demo "drawn blank: plus, gear (add its path data to registerIcons in demo/icons.js)", shell page "drawn blank: gear".
- Network rule: seen by accident before the `sideEffects` fix: the built demo requested the CDN for every icon and both the built-demo line and the new icon line failed with the URLs.

## Not verified
- Not looked at on screen, nor in an artifact frame.
- The check sees only `ui-icon[name]` elements present on load: 15 names on the index, the other three (text-b, text-italic, text-underline) were registered from the fetched set but are not in an element the check reads there; an icon created later by script is unseen.

## For docs/STATE.md
- Replace "Icons from the CDN. `check` answers icon requests itself. Whether a published artifact's page may fetch from jsDelivr is not known." with: a published artifact's frame may not fetch from jsDelivr (seen 2026-11-23); the demo, the shell page, the site and the jig register their icons and load none; `check` fails on a blank `ui-icon` there. Other pages of the kit still use the CDN by default (D21).
- The demo's version of "Recent builds" is unaffected; `demo/dist/demo.html` hash is now ab8aa08abf311ea1 (stale until republished).
