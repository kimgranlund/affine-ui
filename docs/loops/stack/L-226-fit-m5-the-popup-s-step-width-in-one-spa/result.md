# L-226 result

Status: record.

Built M5 (D129). `stepWidth` in `kit/core/popup.js` reads the popup's max-content width through `lengths()` of `kit/core/fit.js` (computed, in the popup's own CSS pixels), not `getBoundingClientRect()`; the header says so. A `null` (no box) gives 0, as a closed popup did.

Test (`kit/test/popup.test.js`): a popover, a `ui-select` and a `ui-menu` in a `zoom: 1.5` ancestor against an unzoomed twin, `--popup-content` compared.

Red before, with the rect restored: the popover (193.5 against 129) and the select (288, 315, 272 against 193), in Chromium, Firefox and WebKit. The menu was not red in any engine. Green after.

Picks, not confirmed: the select is held to 10%, not exactly: after the fix it still differs by 0.3% in Chromium (a 1px border snapped to a device pixel), +8.8% in Firefox and -5.5% in WebKit (text shaped at the zoomed size), the engines' own and not a read in another space. The popover and the menu are held to 0.02px.

Left: the select's residual under zoom, outside this layer.
