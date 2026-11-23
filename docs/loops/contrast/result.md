# Contrast lane: result

**Built.** `scripts/contrast.mjs` (APCA Lc, WCAG 2 ratio, a resolver for `light-dark()` roles, the self-test, `contrastLines`), a `contrast` list in `tokens/color/color.manifest.ts` (type `ContrastPair` in `tokens/manifest.ts`), one hunk in `scripts/check.mjs` (an import and 5 lines after the Radix check). The colour manifest rule and one sentence of `tokens/CLAUDE.md` no longer say "not machine-checked". `check:static`: exit 0, 34 new lines (self-test, pair count, 16 pairs x 2 schemes); the lines it printed before are unchanged.

**Reference.** `apca-w3` 0.1.9 (jsDelivr, read only): `src/apca-w3.js` constants (2.4, 0.2126729/0.7151522/0.072175, 0.56/0.57/0.65/0.62, clamp 0.022/1.414, 1.14, 0.027, 0.1, 0.0005) and the 8 values of `test/index.js` (`#888/#fff` 63.056..., `#fff/#888` -68.541..., `#000/#aaa`, `#aaa/#000`, `#123/#def`, `#def/#123`, `#123/#444`, `#444/#123`), equal to 1e-9; black on white WCAG is 21. Lc is compared unrounded and printed to one decimal.

**Pairs** (Lc light / dark, WCAG in brackets; kind needs: body 75, text 60, border and focus 30)
| pair | kind | light | dark |
|---|---|---|---|
| ink on paper | body | 99.8 (15.6) | 96.2 (16.3) |
| ink on bench | body | 101.6 (16.0) | 95.5 (15.1) |
| ink on tint | body | 85.3 (12.4) | 86.8 (9.1) |
| muted on paper | text | 76.2 (5.6) | 60.7 (9.0) |
| muted on bench | text | 78.0 (5.8) | 60.0 (8.4) |
| bad on paper | text | 70.7 (5.0) | 60.8 (9.0) |
| bad on bench | text | 72.5 (5.1) | 60.1 (8.3) |
| on-accent on accent | text | 78.5 (11.1) | 64.6 (3.3) |
| edge on paper | border, Q3 | 22.4 (1.5) | 10.7 (2.1) |
| edge on bench | border, Q3 | 24.2 (1.5) | 10.0 (1.9) |
| line on paper | border, Q3 | 16.1 (1.3) | 0.0 (1.7) |
| line on bench | border, Q3 | 17.8 (1.4) | 0.0 (1.5) |
| track on paper | border, Q3 | 7.5 (1.2) | 0.0 (1.3) |
| track on bench | border, Q3 | 9.2 (1.2) | 0.0 (1.2) |
| focus ring on paper | focus | 42.7 (2.2) | 26.6 (3.7), Q3 |
| focus ring on bench | focus | 44.4 (2.3) | 25.9 (3.5), Q3 |

These reproduce D26's integers (ink 100/96, muted 76/61, on-accent 78/65, edge 24/10 and 22/11, ring 43/26, track 9/0). D26 gives bad 72/60: that is the bench row.

**Picks.** Pairs come from the `/* tokens */` blocks. Ink on tint is the active option and a pressed button, taken as body. Muted covers help, placeholders, icons and kbd; bad the invalid help text; on-accent the primary label and the check mark and dot. A `known` exception lists its schemes, so the focus ring is known only in dark. Beyond the orchestrator's list I also listed as Q3 `line` (both grounds, both modes; Q3's text names it, 18 and 0) and `track` on paper (the slider's track): both under 30, and leaving them out would turn `main` red or hide them. The Q3 register entry must exist in `docs/STATE.md`, or each pair naming it fails.

**For `scripts/CLAUDE.md`** (add to "What `check` covers", item 1 tokens):
> `contrast` (static): `scripts/contrast.mjs` measures each pair of the colour manifest's `contrast` list, by APCA Lc in both schemes, and prints the WCAG ratio beside it; a pair under its kind's threshold fails, unless it is listed `known` under a question of the register, in which case it must still measure under or that line fails.
> A new pair or a colour change: add the pair to the manifest, run the check, and read its line; a self-test line proves the formula against apca-w3 0.1.9.

**Proofs, each made to fail once and restored.** A muted step lowered in manifest and stylesheet: both muted-in-dark lines FAIL at Lc 31. A known mode that passes (ink on paper, dark): FAIL "it now reaches 75". A self-test value changed: FAIL naming the pair. An unknown question (Q99): FAIL on each pair naming it. The `known` removed from edge, line and track: 12 FAIL lines.

**Not covered.** Accent as text (the kit never uses it; sky-9 would be about Lc 20 on paper). Text on a hover or pressed bench, placeholders on a disabled box, the checked switch's thumb on the accent, any page's own colours. The mode is the scheme, not a remap of an alias. Non-text pairs other than borders, tracks and the ring (the slider fill, the thumb) have no pair. Line stays a Q3 exception: it is decoration, and the user has set no threshold for it. Muted on bench in dark is 60.0, with almost no margin.
