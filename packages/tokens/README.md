# @affine-ui/tokens

The token stylesheets of Affine UI: every length a line of the font size of its scope, the colour scales, motion, seven themes and the page base. CSS only, no script. Every file loads alone; every export is its file's path, so `@affine-ui/tokens/geometry.css` is `node_modules/@affine-ui/tokens/geometry.css` and `https://cdn.jsdelivr.net/npm/@affine-ui/tokens@0.40.0/geometry.css`.

```html
<link rel="stylesheet" href="node_modules/@affine-ui/tokens/all.css">
```

`all.css` is `geometry.css`, `color.css`, `motion.css` and `reset.css` concatenated in that order (never imported), with `@layer base, kit;` ordering the layers. To pick, link them yourself in the same order:

- `geometry.css`: the lengths, the type roles, elevation and the grid. `color.css`: the colour roles and the paint of the materials. `motion.css`: durations and easing. `reset.css`: the page base.
- `color.srgb.css`: instead of `color.css` or after it, the scales' steps in sRGB. `palettes.css`: after `color.css`, every Radix family as `--<family>-1` to `12`. `fonts.css`: after the token files, Inter Tight and IBM Plex Mono from Google Fonts for display headings and the kicker.
- `themes/<id>.css`: after the token files, one theme (`affine`, `editorial`, `glass`, `mauve-violet`, `sage-teal`, `soft-roomy`, `square-dense`); put `data-affine-theme="<id>"` on the root.
- `groups/<id>.css`: one token group alone (`control`, `radius`, `type`, `small`, `levels`, `tiers`, `shell`, `grid`, `elevation`, `color`, `materials`, `motion`). A group that reads another's properties holds that group first, so each file loads alone and any combination of them works in any order: custom properties resolve when read, and a repeated group repeats the same values. Use them or the system files, not both.

The kit's components are in `@affine-ui/kit`, which depends on this package as a convenience; the kit is still headless without it.
