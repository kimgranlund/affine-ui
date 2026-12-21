# L-324: the contrast line measures alpha grounds

Asked: "Measure alpha" (2026-12-11).
Scope: `scripts/lib.mjs`, `scripts/check/tokens.mjs`, `tokens/color/color.manifest.ts`.

The text-strength line (`strengthMeasure` in `scripts/lib.mjs`; D113, L-193) measures APCA Lc for each strength on each ground it pairs with, in both schemes, from the source's sRGB values. It cannot resolve an alpha step, so the six pairs on `--color-field` (`--neutral-a2`) and `--color-field-hover` (`--neutral-a3`), ink, muted and faint, are listed as kind "large" and unmeasured (L-315).

## Do
1. **Composite:** where a ground role resolves to an alpha step, composite it over each rung its `on` list names, in each scheme, in sRGB with the source's alpha. Then measure each strength over each composite. A pair is met only if it is met over every rung.
2. **The six pairs** move from kind "large" to measured. The reviews computed these by hand:
   - every kit surface meets its target, except faint on the hover ground over over-2 in dark, at Lc 28.8 against 30;
   - six cells on under-1 and under-2 miss.

   Report the measured table. Any miss is listed as accepted in the manifest, as D113's four light misses are, each red once it stops missing. Accepting a miss is not a new decision of the user's: D146 fixed the steps. Say each accepted cell in `result.md`.
3. **Fixtures:** one alpha pair measured right against a hand computation, within 0.5 Lc, and one refused when it misses and is not accepted.
4. **Sentences:** the colour manifest's notes on the field pairs (~513), and `tokens/CLAUDE.md` or `scripts/CLAUDE.md` if they say the line skips alpha. Neither file is in scope: if a sentence there must change, say so.

## Rules
- Never open, read or grep `.env` or `.env.example`.
- No commit and no git write by hand. Mutate only in `node scripts/stack.mjs snapshot L-324` copies. Remove your own with `snapshot --remove <path>`, never `--sweep --all`.
- Another builder (L-325) works at the same time. Kill only your own processes, by PID.
- Scratch scripts go in the session scratchpad (`/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/l324/`), never under `scripts/`. Every `cd` ends `|| exit 1`.
- Test: `node scripts/stack.mjs test L-324 --static`. Write `result.md` here.
