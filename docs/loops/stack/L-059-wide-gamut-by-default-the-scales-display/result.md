# L-059: Wide gamut by default, with an sRGB companion file: result

Status: record.

The first attempt was stopped as a plan defect: `kit/test/tokens.test.js` was outside the scope, and the brief misread the sRGB boards. The user then settled the source (D78, "HCT boards for both") and the accent's family (D79, Blue in light as well), and the layer was built on those answers.

## What changed

- **Source (`tokens/color/source/radix/<family>.json`, 31 files, replaced).**
  - The data comes from the user's "Radix colors in HCT" boards. A script read each board's `var DATA = {…}` from the four `.dc.html` files (read only) and checked it against the orchestrator's scratch copies: all four were equal. It also found that `LightP3` equals `DarkP3` and `Main` equals `Dark`.
  - Each step per mode holds:
    - `css` and `oklch`: the Display P3 boards' `s`. These are the default.
    - `srgb.css` and `srgb.oklch`: the sRGB boards' `s`. These are the companion's.
  - Each alpha step holds `css` (`color(srgb r g b / a)`), `srgb` and `alpha`, all from the sRGB boards' `a`. `a` is sRGB in every board: the board draws it through `convertSrgb`, and every channel lies between 0 and 1.
  - The boards carry no tonal ramp, so `tonal` 050 to 950 is kept unchanged from the nowind export.
  - A `source` field names the user's files, the date and D78.
  - The numbers are written as the boards hold them. sRGB hues carry 4 decimals, and P3 hues 2 or 4.
  - The folder keeps its name and the family names.
- **`tokens/color/color.css` and `color.manifest.ts`.**
  - The 144 scale values are the source's. The accent is Blue in both modes (D79), and the manifest's notes read "source: light blue N | dark blue N".
  - The comment, the summary, the rule that names the source and the primitive layer say: Display P3 by default, an sRGB companion, alpha steps in sRGB, and tonal ramps from nowind.
  - The accent and information guidance follow D79.
  - The roles, the four roles of L-058 (hover, press, edge-hover, accent-hover) and the pairs are untouched.
- **`scripts/lib.mjs`.**
  - `colorDefaults(src, gamut)`: with `'srgb'` it takes steps 1 to 12 from `srgb.css`; the alpha steps are the same for both.
  - `colorScales.accent` is `['blue', 'blue']`.
  - New `colorSrgbFile()` builds `tokens/tokens.color.srgb.css`. It is `tokens.color.css` with the 72 scale steps swapped to sRGB and every other line the same, so a page can link it instead of the default or after it.
  - The new file is a row of `outputs()`.
- **`.gitignore`, `package.json`, `scripts/build.mjs`.** The new generated file is in the ignore list, `exports` and `files`, and the build's header.
- **`scripts/check.mjs`.**
  - The "loads alone" list adds `tokens.color.srgb.css`.
  - The pass-through line now also holds the companion's 144 steps to `srgb.css`, its alpha steps to the default's, and every other declaration to `tokens.color.css`.
  - Three new fixtures:
    - a changed step in the companion;
    - the P3 value in place of the sRGB one;
    - a role that differs from the default's.
  - The demo's colour-scheme line reads Blue in light (D79).
  - An upstream mutation made `colorSrgbFile` write the P3 values. After a rebuild the static check failed on that line alone, naming `--accent-2` onward. The code was restored and rebuilt.
- **`kit/test/tokens.test.js`.**
  - The accent is Blue in light.
  - New test: `tokens.color.srgb.css` alone with `reset.css` gives the roles from the sRGB steps, and the body ground is paper. Linked after `tokens.color.css`, the companion wins. `tokens.color.css` alone gives the P3 steps.
  - A guard holds that blue 9 in light differs between the two gamuts, so these lines can tell the two files apart.
- **Guides.**
  - `tokens/CLAUDE.md`: the file table lists the companion, and a Consume line says the default is wide gamut and how to take the sRGB file.
  - `kit/CLAUDE.md`: a comment on the colour link in Consume.
  - `scripts/CLAUDE.md`: the build row, and the tokens item names the companion.
  - Every guide is still within budget.

## Picks, not confirmed

- The source shape: one file per family, keeping the old keys (`steps`, `alpha`, `tonal`, `css`) so that the site, the palettes and the tests read it unchanged, with `srgb` nested in each step. The boards' `t`, `lc` and `lab` (tone, Lc and label tone) are not copied.
- `tokens.palettes.css` takes the boards' P3 steps (it reads `css`), sRGB alpha, and the nowind tonal ramps. It has no sRGB companion, so a page in sRGB that remaps to a palette family gets that family in P3. An sRGB screen maps it.
- The companion is a whole colour file, not only the 72 overrides.
- In the source, `srgb` is an object on a step (`css` and `oklch`) and an array of channels on an alpha step.
- `--accent-contrast` stays white. The boards carry no contrast step, so "the contrast colour from Blue" is still white, as L-041 picked for every scale. The roles table now reads "blue contrast" in both modes, and "blue 9" for the accent.
- Screenshots read: the demo in light and dark, and Colour by role in light and dark. The roles table's top rows show; the accent row was read from the built page. Left unread: `site-color-tokens-1280-{light,dark}-chromium.png`.
- The headless named fallbacks `skyblue` (accent) and `deepskyblue` (ring) are kept. They are component stylesheet fallbacks, outside the scope, and now read as Sky while the accent is Blue.

## Seen (Chromium, 1280px, light and dark)

The shots are `shots/demo-1280-{light,dark}-chromium.png`, `site-colour-by-role-…` and `site-color-tokens-…`.

- **The demo.** In light, the check boxes, the switches, the radio and the range are Blue 9 now, not pale sky. The white ticks and thumbs on them read clearly, which they did not on sky. In dark they are blue as before. Links read Blue 11.
- **Colour by role.** The story draws, and its table names "slate 2 | sand 1".

The screenshot machine is not a confirmed P3 display. On a P3 screen the solids (9, 10, the status 11s) are slightly more saturated than in sRGB; an sRGB screen maps them, so they look close to the sRGB companion. Nobody looked at the companion on screen, and Firefox and WebKit were not shot.

## Now false in docs/STATE.md

- "Colour (D34, D74)": the source is now the user's HCT boards (D78), not the nowind export, and the default is Display P3 with `tokens.color.srgb.css` beside it.
- "take slate and sky in light": the accent is Blue in both modes (D79). "in light, sky 9 is Radix's bright sky, so white ticks … barely show" no longer holds.
- "`npm run check:static` on this tree: 371 passes": it is 396 now.
- The roles table naming "sky contrast" in light: it is now "blue contrast". A comment in `site/pages.mjs`, line 194, still says "sky contrast", and that file is outside this layer's scope.

## After D79, outside the stated scope

`kit/test/pattern-status.test.js` asserted that "the other scheme has another accent". Blue 9 is the same value in light and dark in both boards, so the line could no longer hold. It now compares the ink of the word, which still differs by scheme. I counted it among the "tests that read accent values follow" of the coordinator's D79 message. The brief's D79 section names no test file.

## Check

- **Read-back.** The 31 written source files match the boards on all 744 steps per gamut: P3 `s`, sRGB `s`, and sRGB `a`.
- **`npm run build`.** Exit 0.
- **`npm run check:static`.** Exit 0, 396 passes, no FAIL, no skip. Three `stale` lines: the site, the demo and the jig are behind what was published.
- **`node scripts/check.mjs --only tokens,site,pages`.** Exit 0, 663 passes, no FAIL, no skip, three `stale`. It printed "PARTIAL RUN, NOT THE GATE". The new companion test passes in Chromium, Firefox and WebKit.
- **`node scripts/check.mjs --only pattern-status,slider,spinner,hover-press`.** Exit 0, 678 passes, no FAIL, no skip.
- **The upstream mutation.** It ran before D79. The six pass-through fixtures pass after D79.
- **Not seen failing.** The new browser test was never seen failing. It carries its own guard: blue 9 in light differs between the two gamuts, so the test can tell the two files apart.
- **Not run.** The full `npm run check`, so every other test file has not run against these values.

## Not done

- The full `npm run check`: the orchestrator runs it per batch.
- Republishing the three stale pages.
- An sRGB variant of `tokens.palettes.css`.
