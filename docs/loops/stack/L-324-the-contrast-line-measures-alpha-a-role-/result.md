# L-324: the contrast line measures alpha grounds

Status: maintained.

`strengthMeasure` (`scripts/lib.mjs`) now resolves an alpha step (`roleSrgba`), composites a ground that is one over each rung of its guidance's `on` list in sRGB with the source's alpha (`compositeSrgb`), and measures each text strength over each composite: a cell per rung, scheme and strength. The six field pairs moved from kind "large" to body (ink) and text (muted, faint). 130 cells now, from 70.

## Measured (Lc, target ink 60, muted 45, faint 30; light | dark)

| ground over | ink field | ink hover | muted field | muted hover | faint field | faint hover |
|---|---|---|---|---|---|---|
| under-2 | 61.1 \| 75.7 | **56.0** \| 72.7 | 49.9 \| 62.4 | **44.8** \| 59.4 | **28.3** \| 38.3 | **23.1** \| 35.3 |
| under-1 | 67.7 \| 75.7 | 62.2 \| 72.7 | 56.5 \| 62.4 | 51.0 \| 59.4 | 34.9 \| 38.3 | **29.3** \| 35.3 |
| mid | 73.7 \| 75.7 | 67.7 \| 72.7 | 62.4 \| 62.4 | 56.5 \| 59.4 | 40.8 \| 38.3 | 34.8 \| 35.3 |
| over-1 | 78.8 \| 73.9 | 72.5 \| 70.2 | 67.6 \| 60.6 | 61.3 \| 56.9 | 45.9 \| 36.5 | 39.6 \| 32.8 |
| over-2 | 78.8 \| 70.2 | 72.5 \| 66.2 | 67.6 \| 57.0 | 61.3 \| 52.9 | 45.9 \| 32.9 | 39.6 \| **28.8** |

Bold is a miss; six, each accepted in `strengthAccepted` with `over` (no scope step helps a hover tint, and D146 fixed the steps). Five are light on under-2 or under-1, which no kit surface paints; the sixth is faint on the hover ground over over-2 in dark, 28.8 against 30, which a kit surface does paint (the dialog, popups). The brief and the reviews counted six cells on under-1 and under-2; I find five, so one of theirs meets its target by the sRGB composite here (not traced). The accepted entries are the manifest's, not a new decision of the user's.

## Fixtures (`scripts/check/tokens.mjs`, Node, four lines)

- ink on the field over over-1 in light equals a hand computation, 78.807 (slate 11, slate a2 over slate 1, blended in sRGB, APCA 0.0.98G, computed apart from the code), within 0.5 Lc.
- an alpha miss with no accepted entry is red and names the rung ("faint on field-hover over under-2 (light)"); the real manifest is green.
- an accepted entry with no `over` does not cover an alpha cell.
- an accepted alpha cell that meets its target is red.

All four red with the old `scripts/lib.mjs` (verified in a snapshot copy, removed), green with the new. `node scripts/stack.mjs test L-324 --static`: 569 passes, green.

## Picks, not confirmed
`over` as the accepted entry's key (the cell stays per rung); the sRGB blend (the browser's); ink kind body, muted and faint text, as on the other grounds; the rung list is the ground's guidance `on`.

## Left
`tokens/CLAUDE.md` and `scripts/CLAUDE.md` do not say the line skips alpha: no change. Not run: the full check and any browser engine (static only).
