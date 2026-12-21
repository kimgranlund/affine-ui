# L-285 result: the tokens as DTCG JSON

Status: record.

Builds D172. `@affine-ui/tokens` ships `light.tokens.json` and `dark.tokens.json`, generated from the manifests (`dtcgDocument` in `scripts/lib.mjs`), valid DTCG 2025.10 with value objects.

- **Tokens:** `<group>.<name>` is the group id and the property less `--`, so a name is reversible. 355 tokens a file: every derived length resolved at F = 14px by a typed evaluator (`calc`, `max`, `min`, `clamp`, `var`), exact; one that is not a multiple of 0.25 throws in the build. A derived token keeps `formula` and `line` under `$extensions`, key `io.github.kimgranlund.affine-ui` (the repository's address reversed; unconfirmed by the user).
- **Colour:** the six scales' steps keep their OKLCH components (and the alpha steps their sRGB components and alpha) digit for digit, no hex; `white` is sRGB 1 1 1; every role, and `--paint-outline-line`, is a reference; the focus ring is a `border`; the motion constants `duration` and `cubicBezier`; factors `number`.
- **Kept as CSS** in the root's `$extensions[key].css`, the scheme's `light-dark()` picked: rgb alpha and `color-mix` paints, the casts and their two shades, `--corner-style`, `--label-case`, `--label-tracking` (em), the percentages and `--materials-rim-blend` (1 / 3). Not carried: `--relief-*` (unset) and `--_*`; the root lists them under `excludes`.
- **Package:** the two files are in `exports`, `files`, `packageGenerated`, `packageSetProblems` and the README (a file row and a section).

## Proof (each with its break)

- Format validator (`dtcgProblems`), 12 breaks: an em unit, a missing unit, a dangling or looping reference, a reference to another type, a hue of 360, a name with a period, no type, alpha 2, a duration in em, a bezier x of 2, a stray property.
- Names: a partition against `declaredProps` of the three built stylesheets (token, css entry or listed exclusion, once each); four breaks.
- Digits: the 144 steps against `tokens/color/source/radix/*.json`'s text, and 79 roles against `tokens.color.css`; three breaks.
- Browser (`--only tokens`, all three engines): each of 167 dimension and number tokens, both files, equals the engine at F = 14px; a length moved by 0.25 is named.
- Red on a mutated copy (one hue rounded, control-height + 0.25, `--slot` dropped): the names and digits lines, and the browser line in Chromium, Firefox and WebKit.
- Green: `test L-285 --static` 600 passes; `--only tokens` 682 passes, WebKit run (screen unlocked).
