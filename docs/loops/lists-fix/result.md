# lists-fix: result

Finding 1: `typeahead` now reads a key only when its target is root or one of `items()`. A nested list's keys
reach the inner list alone; a key in a button, link or other control inside root is left alone (Space clicks it).
Header sentence updated. Tests: nested menu, button with Space click, root-as-target.

Finding 2: the 500 ms default, focus leaving and cleanup are three tests with fresh strings, each picked so the
wrong path lands elsewhere (after 650 ms "bl" must stay on Banana; blur then "l" must stay on Apple; after cleanup
"d" must stay on Apple).

Finding 3: the RTL radio group has three radios, so forward and back differ.

Finding 5: one test per guard (typeahead: preventDefault, editable, Ctrl/Alt, already prevented; roving: Alt,
Ctrl, Meta, prevented, active mode target, Page keys never wrap, Home/End land on enabled items, Up from no item;
gridNav: Alt, Meta, Ctrl+arrow, prevented).

Header sentences in `roving.js` (items, onMove) replaced as briefed.

Red proofs (each run in Chromium, Firefox, WebKit, the fault put in then removed): target guard; timeout 5000;
focusout listener; no-op cleanup; preventDefault; editable guard; Ctrl/Alt/Meta; defaultPrevented (typeahead and
roving and gridNav); `flip = 1` (two tests red); active-mode target; Page wrap (both); Home; End; back from none;
gridNav Alt, Meta, defaultPrevented, Ctrl+arrow. All red, each in its named test. The last one printed is green.

Check: `npm run build`, `npm run check:static` and `--only roving,typeahead,radio-group,beforechange`
exit 0, no FAIL or skip; 75 pass lines for typeahead, roving and gridNav across three engines (25 each).
