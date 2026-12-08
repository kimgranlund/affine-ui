# L-249 result

Status: record.

Cause: a test fault, not the code. `kit/test/popup.test.js` never imported the menu, select or option define files, so in `--only popup` those tags were undefined, the menu never opened and `--popup-content` read as NaN; `Math.abs(NaN - NaN) > 0.02` is false, so the menu row passed vacuously (and L-226's earlier greens). In the full suite the tags are defined by other files, the menu really opened, and the row met the engines' own widths under zoom 1.5: Chromium -0.67px (a 1px border drawn at a device pixel), WebKit -11px and Firefox +17px.

Probe (select, same words as plain text): Chromium text 172.72 both ways, popup 192.05 against 192.72; WebKit text 162.27 against 172.72 (-10.4), popup 181.60 against 192.72 (-11.1); so Chromium and WebKit move by the text's own move, to 0.7px. Firefox text moves -10.3 while the popup moves +17.1: Firefox lays the rows' paddings out differently under zoom (the old "Firefox under zoom, the kit's geometry" gap), not a read in another space.

Built: the test imports the five define files, throws when a list did not open, measures each list's words as plain text under the same zoom and holds the popup's move to the text's move within 0.7px (Chromium and WebKit); the popover stays exact in all three; Firefox's select and menu rows are not held (stated in the test and here). No tolerance on the width itself, and no code change in `popup.js` (L-226's read stands).

Red before: with `getBoundingClientRect()` restored, the popover is 193.5 against 129 in the three engines and the select 288 / 272 against 193 in Chromium and WebKit (95 and 90 unexplained). Green after, `--only popup,menu,select` four times (789 passes).

Pick, not confirmed: 0.7px for the border's device-pixel snap. Left: Firefox's select and menu widths under zoom (+17px) are unmeasured by any line.
