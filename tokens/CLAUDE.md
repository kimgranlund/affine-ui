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
reset.css                  SOURCE: the page base (font, background, colour, the body's line height and a scope's); loads alone
fonts.css                  SOURCE: optional, loads Inter Tight and IBM Plex Mono from Google Fonts and wires type roles to them
tokens.palettes.css        GENERATED, optional: every family of color/source/radix/. Never edit.
themes/                    SOURCE: theme.ts (the shape), registry.ts, <id>.theme.ts; each built into tokens.theme-<id>.css, GENERATED
```

Groups: `control`, `radius`, `type`, `small`, `levels`, `tiers`, `layout`, `popup`, `page`, `elevation`, `color`, `materials`, `motion`. Every token starts `--<group id>-`, but `--F` (D185); `renames.json` maps each old name to its new one. Geometry: `docs/model.md`.

## Consume

- A page links `tokens.geometry.css`, `tokens.color.css`, `tokens.motion.css` and `reset.css`, in that order, and each component's CSS file (see `kit/CLAUDE.md`). They then work anywhere on it. Each token file loads alone: every `var()` in them has a fallback or names a property of its own file. A colour fallback is the name in the colour manifest's `note`.
- **Colour** is a pass-through (D74): each step is its source file's own `css` (OKLCH) in `color/source/radix/<family>.json`, from the user's HCT boards (D78). Six scales (`color/color.manifest.ts`): neutral slate | sand, accent blue, critical, warning, success, information, each `-1`…`12`, `-a1`…`a12` and `-contrast`. To change one, remap a step on `:root` for both modes, after `tokens.color.css`: `:root { --color-accent-9: light-dark(#e5484d, #ff6369); }`. `data-theme` on the root forces a mode.
- **Wide gamut by default:** steps 1 to 12 are the Display P3 boards' values (an sRGB screen maps them); to stay in sRGB link `tokens.color.srgb.css` instead of `tokens.color.css`, or after it: the sRGB boards' steps, every role the same. Alpha steps are sRGB in both.
- **Another family:** link the optional `tokens.palettes.css` after `tokens.color.css`; each of the 31 (steps in Display P3, tonal ramps from the nowind export) is `--<family>-1`…`12` and `-a1`…`a12` per mode, and `-050`…`950`. Then remap: `:root { --color-accent-9: var(--violet-9); }`. The JSON is the build's input only; edit neither it nor the CSS.
- **Faces:** link `tokens/fonts.css` after the token files for display headings and kickers in their own faces. Without it nothing changes, even with a page's own `--font-mono` (declared in no token file). With it: Inter is imported, display, heading and subheading take Inter Tight, Display takes weight 800 (`type-roles.css` keeps 600), the kicker, number text and mono textarea take IBM Plex Mono. Only it reads `--type-font-display`.
- **Set text** with a type role: a heading is `<h2 class="ty t-heading">`, a heading outside a kit part is `class="ty t-title"` at a card's or dialog's size (`ui-card` and the dialog, drawer and alert patterns already set their heading part to it); `sm` or `lg` beside it reads the scale at text 2px smaller or larger.
- **What each token is for:** every manifest's `system`, `layers` and `guidance` (`tokens/manifest.ts`); the roles, kicker and faces in `tokens/type/type.manifest.ts`, the colour roles and aliases in `tokens/color/color.manifest.ts`; all of it, geometry, motion and materials too, in short in `kit/catalog.md`, and those three on their token sheets. A new geometry, motion or materials token needs an entry with `what`, `use` and `scales`. Words: `docs/vocabulary.json`.
- **Materials** (D77): `data-material` on any region (`flat`, `physical`, `frosted-glass`, `liquid-glass`, `outline`; none is Flat) repaints the surfaces in it, nearest wins. A surface reads `--materials-relief-<relief>-<aspect>` behind its own property; a material sets every relief role and nothing else, never a length (`check` walks every box). A lit material's rim is the border (D90): `background: var(--_<id>-rim,) var(--_<id>-bg)`, and a state sets `background-color`.
- **A theme** (D75, D76) is a named set of inputs: link `tokens.theme-<id>.css` after the token files and put `themeAttributes(theme)` (`scripts/theme.mjs`: `data-affine-theme`, and `data-material` unless Flat) on the root, never a region, since the roles resolve on the root. `data-theme` stays the scheme. Its steps are Display P3, as `tokens.color.css`'s; its faces, if any, are copied into that file under its root (L-067).
- **Resize a region:** give an element the class `scope` and a font size. Every derived token re-resolves for it.
- **Set a kind of page:** wrap it in `<ui-tier tier="content">` (or `brand`), or add `class="scope tier-content"`.
- **Read derived tokens only** (`--control-height`, `--control-slot`, `--control-margin`, `--control-inset`, `--control-gutter`, `--radius-control`, `--levels-surface-padding`, …). Never a constant (`--control-slot-slope`), and never a length literal.
- Distances are measured from the outer edge. Padding is the distance minus `--control-border`: `padding: calc(var(--levels-surface-padding) - var(--control-border))`.
- To find a token: open the group's manifest. `line` gives its value as a line in F at the defaults (`--control-height` is `4F - 26`).

## Author

A group stylesheet has exactly this shape, and `scripts/build/tokens.mjs` parses it (`sections`), so keep it:

```css
:root {                       /* constants: literals, declared once */
  --name: value;  /* note */
}

:root, .scope, ui-tier {      /* derived: calc() over constants and other derived tokens */
  --name: calc(...);
}

/* rules */                   /* optional: selectors of this group, after this exact comment */
```

**Change a constant**
1. Edit the value in `<group>/<group>.css`.
2. Edit the same `default` in `<group>/<group>.manifest.ts`, and any `line` it changes.
3. `npm run build && npm run check`. The jig's rules run in the check: a failing rule means the value breaks the system, not that the rule needs loosening.
4. Record why in `docs/decisions.md`.

**Add a derived token:** add it to the derived block and to `derived` in the manifest with its `formula` copied exactly. Give `line` when it is a single line in F.

**Elevation is generated:** its casts are written by `elevationCasts` in `scripts/theme.mjs` from the group's constants into `tokens.geometry.css`; `elevation.css` and its manifest hold the constants only. Change a constant in both, then build. A shadow may be fractional (D82); use a cast as `box-shadow: var(--elevation-h3)`.

**A material is a scope** in `materials/materials.css` after `/* rules */`: `@scope ([data-material="<id>"]) to ([data-material])` on `:scope, .scope, ui-tier` (a cast resolves where declared), setting each relief role to a value or `initial`.

**Add a theme:** `tokens/themes/<id>.theme.ts` (copy a swap) holding only the inputs it changes, each with its reason, then a line of `registry.ts`; `check` refuses a role, a step, a derived token, a default and a value of another kind. A jig change set becomes one through `themeFromChangeSet` (`scripts/theme.mjs`) and `themeSource` (`scripts/build/themes.mjs`).

**Add a group:** make `tokens/<id>/<id>.css` and `<id>.manifest.ts` (copy `radius/`, the smallest geometry group), then add it to `registry.ts`. It lands in `tokens.geometry.css` unless it is `color`, `materials` or `motion` (`tokenKind` in `scripts/build/tokens.mjs`).

Rules for a new value:
- A token is a line `a·F + b`. It is whole at every whole font size exactly when `a` and `b` are integers. Check the two numbers; do not sample sizes.
- A rule comparing two lines holds across the range when it holds at both ends (10px and 22px). A floor or cap adds the size where it starts.
- **No token-driven `line-height` on an element that declares `--F`** (the root, `.scope`, `ui-tier`). Firefox reads `line-height: var(--type-line-body)` there as a cycle through the registered `--F` and voids the tokens that line height reads, and everything built on them. Put it on `body` or on the children: `reset.css` gives a scope's direct children its `--type-line-body` in `@layer base`, below the kit. A literal or an `em` value is fine.
- A constant the jig should tune also needs a dial: see `jig/CLAUDE.md`.
- `color` and `motion` are not geometry. Both are left out of the jig build. Colour is passed through, never judged (D74): `check` holds each step to its source file and every kit stylesheet to the pairs of `contrast` in the colour manifest, which say which role sits on which ground. Reduced motion stays in each component's stylesheet.
- When a stack layer changes a theme's constants, name `theme-corners` and `tokens` in `done --only`: kit tests pin a theme's lengths, and `geometry` alone does not run them (L-130 was committed red).
