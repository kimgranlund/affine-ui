# L-268: review fixes for L-263 and L-264

Changed (scripts only):
- `scripts/check.mjs`: `exposeDrive`'s `release` step clears `dragFramed`, as `up` does. A fixture (down over a frame, release, three clicks landing 300px off) now expects framed 1, checked 3, faults 3, inside the existing pointer read-back line. A toMarkup fixture writes `BR` and `INPUT` as void elements.
- `scripts/CLAUDE.md`: the bundle line says the jig's class "or its view" writes.

Red proofs (in a snapshot copy, never the main checkout):
- `VOID_TAGS.has(lower)` back to `has(tag)`: the static check fails the "blocks: a block's view ..." line.
- `dragFramed = false` removed from `release`: `check.mjs --only pages` fails the pointer read-back line (in the fixed tree it passes).

Left: nothing from the three findings. The static check passes; the full browser check was not run.
