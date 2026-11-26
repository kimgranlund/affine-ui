# L-059: Wide gamut by default: result

Status: record.

## Outcome: plan defect, nothing built

I changed no file in scope. The layer cannot be built inside its declared scope, and the brief's reading of the sRGB source is wrong in part.

## The defect

1. **`kit/test/tokens.test.js` is outside the scope, and it must change.** Its tests "each token file loads alone" and "the roles are the confirmed steps of the source in each mode" hold `tokens/tokens.color.css` to `tokens/color/source/radix/<family>.json`, through `step(mode, scale, n)`. The test reads these steps, and each has a P3 `s` that differs from its sRGB mapping `ss`, even with hue at 2 decimals:
   - sky 9 in light (accent and the file-alone probe);
   - blue 9 in dark;
   - step 11 of red, amber, green and blue in both modes.

   So with the P3 values as the default, the kit suite fails in all three engines. The fix needs to widen the scope to `kit/test/tokens.test.js`, so that the default is expected from the P3 source and a new case checks the companion against the radix source.
2. **The brief says the sRGB boards' `s` "equals the kit's current source exactly". It does not.** Comparing hue at 2 decimals, since the boards carry 4 and `radix/*.json` carries 2, the sRGB boards' `s` matches `radix/<family>.json` on 620 of 744 steps.
   - The 124 that differ are mostly chroma in light. For example, tomato 1 in light is C 0.0371 on the board and 0.0286 in the source.
   - They fall across 30 of the 31 families; only gray matches throughout.
   - The six scales are touched: red has 6 steps in light and 2 in dark, blue 7 and 2, amber 3 and 3, green 3 and 1, sky 1 and 3. Slate and sand match.
   - The P3 boards' `ss` matches radix on 483 of 744.

   So "the user's own sRGB export" and "the current values, unchanged" are two different sets. Which one the companion holds is the user's choice. If it is the current values, it is the radix files; if it is the board, it is `Main.dc.html`'s `s`.

## Settled by reading (for the rebuilt brief)

- `LightP3.dc.html` and `DarkP3.dc.html` hold identical data, and so do `Main.dc.html` and `Dark.dc.html`; only the default mode differs.
- In both boards the `a` arrays are sRGB. The board draws them through `convertSrgb`, and every channel lies between 0 and 1. So the brief's else-branch applies: keep today's alpha steps. The P3 boards' `a` differs from the sRGB boards' on 334 of 744 entries.
- No settings change is needed. `.claude/settings.json` already denies edits to `tokens/tokens.*.css`, which covers a `tokens.color.srgb.css`.
- The colour values live in the source `tokens/color/color.css` and in the manifest's 150 `default`s. `tokenFile('color')` concatenates them, so the P3 values are written there, both inside scope.
- The other readers of the radix source are:
  - the demo and jig colour lines in `scripts/check.mjs` (in scope);
  - `site/pages.mjs` and `scripts/site-check.mjs`, which use the palettes, not the semantic steps, and parse the manifest's "source: light slate 1 | dark sand 1" notes.

  The last two need no change while the palettes stay sRGB and the notes keep that form.

## Suggestions when the scope is widened (picks, not confirmed)

- Keep the P3 source as per-family files `tokens/color/source/hct-p3/<family>.json`, with the board arrays unchanged and a `source` field naming the user's file and the date. Read them with a separate reader beside `colorSource()`.
- Build the companion as the full colour file with the 144 steps swapped, so that it works both instead of and after the default.
- Write the P3 values from the arrays as they are, without rounding the hue.
- Keep `tokens.palettes.css` in sRGB: the brief does not name it.

## Not done

Everything in "What to build": the copy of the P3 source, the default and the companion, the checks, the guides and the screenshots. I ran no build or check, since nothing was changed.
