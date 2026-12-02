# L-142 result: the site's check lines, faster

Status: record.

## Measured (before, `--only site`, same machine, engines at once; `SITE_PROFILE=1` prints each line's time)

The site's lines took 191.2 s (Chromium), 132.4 s (Firefox), 195.1 s (WebKit), 604 passes. Top costs in Chromium, one page walked in turn: the fit walk 46.5 s (111 pages at four widths, each page view waits 4 to 8 frames), the grid walk 31.1 s, the row-hover line 31.4 s (Firefox 30.7, WebKit 31.4), the narrow walk 15.5 s, the matrix's interaction rows 11.2 s, the heavy fixture 10.6 s, Width 9.6 s, the first page walk 8.1 s. The run used about 113% of one core on 18 cores: the cost is waiting for frames, not computing.

## Built

- `scripts/site-check.mjs`: the narrow, grid, bar and text-role, fit, Width and heavy walks each run on a page of their own in a context of their own (own storage), started first and at most `SITE_PARALLEL` (6) at once; the grid walk and the fit walk are cut by width, the narrow walk by text size. The loading lines (1 to 1c, tables) still run first on the main context. Every `check(...)` line is unchanged and is made in the order it always printed; only the loops that fed it moved.
- `siteWiring` runs in three shards, each in a browser of its own (pages of one Firefox share a mouse session). Each line is independent (it opens its own page from empty storage); the shards divide the lines by `WIRING_COST` (the two long lines are listed, the rest count one), the same split in each, and return their checks tagged with the line's number; they are made in line order. A beat comes after each line, so the stall bound still reads progress.
- `scripts/check.mjs`: passes `newContext` and `ownContext` to `siteBrowser`; `SITE_PROFILE=1` prints a `time` line per site check (off by default, no extra pass lines).
- `scripts/CLAUDE.md`: the bounds line.

## After

Chromium 38.2 s, Firefox 45.0 s, WebKit 39.7 s (the whole `--only site` run, with static sections). 604 passes; the sorted `pass` lines, tallies included (elements, parts, page views, exhibits), are identical to before. The slowest remaining piece is the row-hover line (about 31 s, waits of 500 ms that prove a preview does not open early) and the first page walk.

## Nothing stops biting

Two mutations in a copy, each red in all three engines: a 3px shift of `#page` and the Copy announcement text changed (the grid, bar, narrow, Width, heavy walks and the Settings, stage, hover, narrow-Settings and Copy lines, from all three wiring shards, failed); then specimens clipped to 30px and the part label red (the fit, tight-wide, text-role, Width, frame and matrix lines failed).

## Found

- A page of one context shares localStorage with every other; the walks and shards each have a context, which is why the Width walk and the wiring lines can run beside the rest.
- The shards pin the order of lines by call count, so a line added or removed in `siteWiring` moves later lines between shards without changing what runs.
- Left: the row-hover line is one 31 s line; splitting it would change the printed lines.
