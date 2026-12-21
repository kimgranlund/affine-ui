# L-335 result: `--color-link` (D161)

Status: built, the tokens and site sections green alone (`node scripts/stack.mjs test L-335 --only tokens,site`: 788 passes, no browser engine in these sections).

## Built
- `tokens/color/color.css`: `--color-link: var(--accent-11)` after `--color-accent-hover`.
- `tokens/color/color.manifest.ts`: the constant (fallback `steelblue`), a strength `{ role: "--color-link", target: 45 }`, eleven `contrast` rows (kind text) on every ground ink is on, the guidance entry (`what`, `use`, three `avoid`, `on`, eleven `pairs`), and `--color-link on <ground>` in each of the eleven grounds' own pairs.

## Picks, not confirmed
- Fallback `steelblue`: oklch hue 245.7 against accent 11's 251.8 (cornflowerblue 261.3, lightskyblue 236.8); it is on the Medium list.
- Kind `text` and target 45 (muted's), as the brief says.

## Measured Lc (APCA, sRGB; no miss, nothing added to `strengthAccepted`)
Light / dark. Opaque grounds: under-2 60.3 / 68.8, under-1 67.3 / 68.8, mid 73.7 / 68.8, over-1 79.2 / 67.4, over-2 79.2 / 64.4, tint 67.4 / 64.1, hover 60.3 / 59.7, press 52.6 / 53.7, track 60.3 / 59.7.
Field over rung (under-2, under-1, mid, over-1, over-2): light 56.0, 62.6, 68.5, 73.7, 73.7; dark 67.4, 67.4, 67.4, 65.6, 61.9.
Field-hover over the same: light 50.9, 57.0, 62.5, 67.3, 67.3; dark 64.4, 64.4, 64.4, 61.9, 57.9.
Lowest 50.9 (light, field-hover over under-2), above 45.

## Mutations
None run: the layer adds no test, and the existing lines (schema, pairs, strength, fallback list, site row) are static, so there is no per-engine red to report. Not tried: a mutation of the target above 50.9, which would turn the strength line red on that cell.
