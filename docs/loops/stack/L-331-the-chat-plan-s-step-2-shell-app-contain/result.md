# L-331: data-rail="remove" (narrowed by D164; `contained` not built)

Built: in the rail (sidebar narrower than 8em) a descendant marked `data-rail="remove"` is `display: none`: no box, no name, no focus. `"hide"` is unchanged. The sidebar's manifest says to put a control under "remove", never "hide".

Files: `kit/shells/app/components/sidebar/sidebar.css`, `sidebar.manifest.ts`, `kit/test/shell-app.test.js` (a test at 10, 14 and 22px).

Mutation: the `display: none` rule deleted in a snapshot. Red in Chromium and Firefox, at F 10, 14 and 22 ("expected [none,0,false], got [inline,1,true]"). WebKit: owed (the screen was locked; its run failed on the unlocked-screen line).
Green: `node scripts/stack.mjs test L-331 --only shell-app,pages`, 770 passes, WebKit owed to the batch.
The accessibility tree is not read (a test page has no CDP): "not in the tree" is shown by no box and no focus.
