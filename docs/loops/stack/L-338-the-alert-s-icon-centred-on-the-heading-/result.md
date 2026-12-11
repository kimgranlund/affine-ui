# L-338: the alert's icon on the heading's line

Built: the icon's centre is on the centre of the body's first line. Offset = (line - icon box) / 2: with a heading `(--line-title - 2 * --icon-sm) / 2`, without one `(--line-body - icon box) / 2`. At 10, 14 and 22px both are exactly -3px (a whole number at these three sizes; no rounding anywhere). The icon moves by `position: relative; top`, so no box changes: the alert's height is the same (82 at 14px), and the icon rises 3px into the padding above, which is wider (11, 19, 35px). Without a heading the description's line is shorter than the icon, as before the icon's box sets the alert's height; the icon then sits centred on the line and the extra height is below it (reported, not changed).

Public properties: `--pattern-alert-icon-offset` (heading), `--pattern-alert-icon-offset-description` (no heading); example "No heading" added so the reach checks drive the second.

Pinned (L-329): only the icon's top changed: 12, 20, 36 became 9, 17, 33; widths, heights, body, heading, description and body bottom are as before.

Mutation: both offset rules emptied, in a snapshot. Red in Chromium and Firefox: the geometry test, the pinned test and the new centres test at 10, 14 and 22px, and the two property-reach lines. WebKit: its lines did not run (the screen is locked: "the screen is unlocked" line FAILs), so WebKit is owed.

Check: `node scripts/stack.mjs test L-338 --only pattern-alert,site,pages` green, WebKit owed to the batch.
