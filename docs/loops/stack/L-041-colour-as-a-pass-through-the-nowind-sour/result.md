# L-041: Colour as a pass-through: result

Status: record.

## What changed

- **Source.** The 31 family files `<family>.json` of nowind's `theme/colors-raw` are copied byte for byte (checked with `cmp`) into `tokens/color/source/radix/`. nowind's `*.dtcg.json`, `semantic.*` and CSS were not copied. `tokens/color/source/radix-hct.dtcg.json` is deleted.
- **`scripts/lib.mjs`.** `colorSourcePath` is `tokens/color/source/radix`. `colorSource()` reads every family file, in name order. `colorScales` maps the six scales to their families. `colorDefaults()` gives each scale's steps 1 to 12 and a1 to a12 as `light-dark(<light css>, <dark css>)`, its `-contrast`, `--color-on-accent` (`var(--accent-contrast)`) and the four status roles (`var(--<role>-11)`). `paletteFile()` writes each family's steps, alpha steps and tonal 050 to 950 from the source's `css`, unconverted. `tokens.palettes.css` keeps its names. Its families are now in alphabetical order; the old source began with gold.
- **`tokens/color/color.css` and its manifest.** The file holds six semantic scales: neutral (slate | sand), accent (sky | blue), critical (red), warning (amber), success (green) and information (blue). Each has `-1`…`12`, `-a1`…`a12` and `-contrast`, which makes 150 constants, each a literal OKLCH or `color(srgb … / a)` pair from the source. No role holds a literal colour any more: `--color-on-accent: var(--accent-contrast)`, and `--color-critical: var(--critical-11)`, with warning, success and information the same way. The other roles are as before (D26). Each scale has one guidance entry of kind `alias`. The summary, the rules and the primitive and semantic layers now describe the pass-through. Every Lc, APCA and "literal that does not follow a remap" sentence is gone from the manifest. The `contrast` list and its kinds are kept as they were, renamed nothing, and are described as structure.
- **`scripts/token-schema.mjs`.** `SCALE_STEP` matches a step of any of the six scales (`aN` and `contrast` included). The role and alias kinds and `aliasReads` use it, so a kit stylesheet that reads `--critical-11`, `--neutral-a3` or `--accent-contrast` now fails. `colourSourceProblems()` compares a stylesheet's declarations with expectations built from the source.
- **`scripts/check.mjs`.**
  - The colour-defaults line now covers all 155 names.
  - New line: each of the 1,333 values of `tokens.palettes.css` and the 144 steps of the six scales in `color.css` equals the source's `css` for its step and mode, read straight from the JSON.
  - A fixture line holds three cases: one changed step in the palettes, one in a semantic scale, and a hex where the source has OKLCH.
  - Four new fixtures for the alias rule.
  - The demo's colour-scheme line computes its expected colours from the source's `css` in the engine, not from hex.
  - The spinner's pixel lines draw sizes none, lg and sm.
  - To see the new line fail, `--warning-a4` was changed in `color.css` and then put back. The line failed and named the step.
- **`kit/test/tokens.test.js`.** It reads the family list from `tokens.palettes.css` and fetches each source file, then expects each file's `css`. It also asserts that there are 31 families.
- **Spinner (D73).** `ui-spinner` with no `size` is now md. The base `--spinner-ring-size` and `--spinner-ring-width` read `--mark-md` and `--range-track-md`. `--spinner-md-ring-*` is renamed `--spinner-lg-ring-*`, and the CSS rule is `[size="lg"]`. The class default is `'md'`, and the manifest's example "Size md" is now "Size lg". The spinner's tests follow these changes.
- **`tokens/CLAUDE.md`.** The Consume lines for colour and for another family now describe the pass-through. The Author line says colour is passed through and never judged.
- **`docs/vocabulary.json`.** The definition of `colour-alias` now covers the 150 steps of the six scales. The definition of `contrast-kind` no longer speaks of a threshold. No field was renamed.

## Picks, not confirmed

- `-contrast` is `light-dark(white, white)` on every scale, as the brief said. nowind's own neutral contrast is an off-white and near-black pair (`oklch(0.9397 0 202.2)` and `oklch(0.1806 0 30.32)`), and the family files hold no contrast step. In light, sky 9 is `oklch(0.8611 0.1027 217.8)`, Radix's bright sky, so white on it is pale. This is visible in the screenshots and is not judged here (D74).
- `--color-on-accent`'s fallback stays `black`, and each status role keeps its named fallback in its note.
- The scales' guidance entries cite D74.
- The order of families in `tokens.palettes.css` is alphabetical.

## Found

- **The site's rule check read only `rgb()` (fixed after the scope was widened).**
  - Before: with OKLCH tokens, the hierarchy walk in `scripts/site-check.mjs` read every table rule as `null`. Its line failed in all three engines, 156 wrong each.
  - Now the walk takes `COLOUR_IN`, an exported reader for every colour form an engine computes (rgb, rgba, hsl, hwb, lab, lch, oklab, oklch, color()), alone or inside a gradient. The walk receives it as a source string, since it runs in the page.
  - A static line holds 9 cases taken from the three engines' computed values. The rgb()-only reader misreads 5 of them, and the line fails if the cases cannot tell the two readers apart.
  - No other rgb-only parser was found in `site-check.mjs` or `check.mjs`.
- **The roles table names families (fixed with the scope).** `stepOf` (`site/pages.mjs`) and `stepIn` (`scripts/site-check.mjs`) were changed together. Each reads a step of any of the six scales, including a-steps and `-contrast`, and prints that mode's family from the colour manifest's source notes. Paper is "slate 2" in light and "sand 1" in dark; on-accent "sky contrast" and "blue contrast"; critical "red 11". The table used to say "neutral 2" and "accent 9"; it now names families throughout, which is a pick.
- **Made true (fixed with the scope).**
  - `scripts/CLAUDE.md`, tokens item: the pass-through line and the source folder. The file keeps 60 non-blank lines.
  - `tokens/manifest.ts`, `ContrastPair`: the APCA thresholds are gone, and `kind` now says what the foreground is drawn as. `known` is described as a field left from before D62 that nothing reads.
  - Still false, not in scope: D34 in `docs/decisions.md` names the old file.
- **The colour sheet is long.** Its constants table is now 150 rows of four-line OKLCH values, with no swatches.
- **Breaking renames:** `--spinner-md-ring-size` and `--spinner-md-ring-width` become `--spinner-lg-ring-*`. The base names now mean md.

## Now false in docs/STATE.md

- "Colour (D34)": it is no longer the HCT export, and `radix-hct.dtcg.json` is gone.
- "Role pairing": "Status roles … step 11 of its scale" still holds, but each role now points at it.
- "`ui-spinner` still defaults to `lg`", and "the spinner … read the large mark and track": it is md now.
- The guidance count: the colour manifest's guided tokens grow from 43 to 169 (all 169 constants).

## Screenshots (shots/, ignored by git)

There are 36 files (the "Colour by role" and colour sheet images were retaken after the step names changed, over the first ones), all at 1280px, light and dark, in Chromium, Firefox and WebKit:

- the colour sheet: its head, and the full page;
- "Colour by role";
- the demo: the full page, plus viewport crops of its first screen (`demo-top-*`) and of its Status section (`demo-status-*`).

I read these:

- "Colour by role" in light (Chromium) and dark (WebKit). The swatches draw in the new colours: slate and sky in light, sand and blue in dark, and red, amber, green and blue tones. In that first set the roles table showed raw `var()` cells, which the later fix replaced.
- The colour sheet's head in dark (WebKit): OKLCH values wrap over four lines.
- The demo's first screen in light (Chromium) and dark (WebKit). In light the accent is Radix's bright sky. The white ticks of the checked check boxes and the white thumbs of the switches are barely visible on it. That is the `-contrast` pick on a bright step 9, and it is the user's to look at, not judged here (D74). In dark, the blue accent carries the white marks clearly.
- The demo's Status section in light (Firefox) and dark (WebKit). Badges and alerts draw red, amber, green and blue text and edges in both schemes. The selected tab's tint is accent 5.
- The full demo in dark (Firefox), at reduced size: nothing was visibly blank at that size.

I did not read the other 28 images, so the same views were not compared across engines.

## Check

- `npm run build`, then `npm run check:static`: exit 0, 371 passes.
- `npm run check` (run under the sandbox's gate lock): exit 0, 6,826 passes. Chromium 2,152, Firefox 2,151, WebKit 2,151; no `skip`.
- It prints four `stale` lines: the site, the demo and the jig are behind what was published, and the run board is 2 rows behind.
- The full run before that one failed once, on one line: "firefox: the heavy fixture site does not scroll sideways at 380px at 22px text". That run's heavy page had 0 component rows. The line passed in the earlier full run, in the `--only site` rerun and in the green run, so it looks like a load-timing flake; its cause was not found.
- After the first screenshots, "Colour by role" was shot again. Light Firefox was read: the roles table names families ("slate 2", "sky contrast", "red 11", "blue 11").

## Not done

- Republishing the stale pages, and the run board: the orchestrator's.
- D34 in `docs/decisions.md` still names the old source file (not in scope).
