# L-072 result

Status: record.

## Built

- `scripts/check.mjs`: per engine, under `--only pattern-table`, three lines (the kit part, after the spinner's): at 22px text, in light and in dark, each sort caret (ascending, unsorted, descending) and the grabber paints inside its box, as a glyph (fewer than 0.8 of the box's pixels, so a lost mask that leaves a filled square fails) and no pixel in the 3px beside it; and under forced colours each mark still paints. Pixels are read from a screenshot of a table in a fresh page that links the real token files and `table.css`.
- `scripts/CLAUDE.md`: L-068's lines and this one, inside 60 lines and 70 words each (the elevation line carries the h3 pin, the Materials table and the theme walk; the taxonomy line the prototypes; the drive and Chromium lines merged to free one line for the hover rule, the touch line and the pixel line).

## Proofs (each restored after)

- Every `mask-image` (and `-webkit-` twin) renamed: the two scheme lines and the forced-colours line red in all three engines ("a::before paints 484 pixels of its 22px square: it is filled, not a glyph"). First try removed only the unprefixed property and stayed green, because Chromium and Firefox honour the `-webkit-` one; and a first version of the line (no fill bound) stayed green with the mask gone, which is why the bound exists.
- The `forced-colors` rule emptied: only the forced-colours line red, in Chromium and Firefox. WebKit stays green: it reports forced colours but draws as normal (its line's text says so).
- `table.css` is byte-identical to before (L-071 owns it).

## Found

- `scripts/CLAUDE.md` may not name the prototypes folder with a slash (the reverse-reference line reads it); worded "the prototypes".
- Last `--only pattern-table`: exit 1 for one line, not mine: "webkit: the screen is unlocked, so its test mouse lands where it is sent" (the screen was locked; the known gap). The Chromium and Firefox passes are read; WebKit's table lines did not run in that final run (they passed in an earlier one).
