# tokens/

The system itself. Everything else in the repo reads these values.

```
registry.ts                every group, in load order
manifest.ts                the shape of a group manifest
<group>/<group>.css        SOURCE: the group's constants and derived tokens
<group>/<group>.manifest.ts   the group's contract: each token, its formula, its line in F, its rules
tokens.geometry.css        GENERATED, not in git (D63; npm run build): every group but color and motion. Never edit.
tokens.color.css           GENERATED: the color and materials groups. Never edit.
tokens.color.srgb.css      GENERATED: the same with each scale step in sRGB, the companion (D78). Never edit.
tokens.motion.css          GENERATED: the motion group. Never edit.
reset.css                  SOURCE: the page base (font, background, colour, the body's line height and a scope's) and the class .visually-hidden; loads alone
fonts.css                  SOURCE: optional, loads Inter Tight and IBM Plex Mono from Google Fonts and wires type roles to them
tokens.palettes.css        GENERATED, optional: every family of color/source/radix/. Never edit.
scale.js                   SOURCE: colorScale(color), a whole scale from one colour, and scaleCss, which writes it as tokens; the package ships it
design.js                  SOURCE: a design as one flat JSON object, checked and written as a theme's CSS, for `affine-ui-theme` theme.js and a page that edits one; the package ships it inside those two
theme.js                   SOURCE: themeCss(design), a design as a theme's CSS from JavaScript, and themeAttributes, what the root carries; the package ships it
values.js                  SOURCE: tokenValues(size, constants), every length as a number at a font size, with no browser; the package ships it
calc.js                    SOURCE: a formula's value (calc, max, min, clamp, var), for values.js and the DTCG files
theme.data.js              GENERATED: the constants, formulas, families and themes theme.js and values.js read. Never edit.
scale.data.js              GENERATED: each family's steps as numbers, for scale.js. Never edit.
themes/                    SOURCE: theme.ts (the shape), registry.ts, <id>.theme.ts; each built into tokens.theme-<id>.css, GENERATED
```

Groups: `control`, `radius`, `type`, `small`, `levels`, `tiers`, `layout`, `popup`, `page`, `elevation`, `color`, `materials`, `motion`. Every token starts `--<group id>-`, but `--F` (D185); `renames.json` maps each old name to its new one. Geometry: `docs/model.md`.
