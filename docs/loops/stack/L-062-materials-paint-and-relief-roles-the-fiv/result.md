# L-062 result: Materials: paint and relief roles, the five materials as scopes, surfaces read the relief roles

Status: record.

## What changed

- **`tokens/materials/`** (new group, system colour, in `tokens/registry.ts` after colour; built into `tokens/tokens.color.css` and so into the sRGB companion and the jig's colour block; `tokenKind` in `scripts/lib.mjs` routes it, and the jig's geometry host block skips it):
  - **Paint roles** (primitive, 20): `--paint-bevel-top`, `-bevel-bottom`, `-bevel-ring`, `-recess-ring`, `-recess-lip`, the frosted and clear rim (`-rim-<frosted|clear>-top`, `-bottom`, `-ring`, `-glow`, `-outer`) and sheen (`-specular-frosted`, `-specular-clear`), each a `light-dark()` pair over white and Massimo's shade at Massimo's alphas (dark: his own or the shade ×3, the lit ÷4); `--paint-glass-face-frosted` and `-clear` (the over-2 rung at 56% and 18% by `color-mix`); `--paint-outline-line` (the muted text role).
  - **Glass inputs** (4): `--materials-frosted-blur` 1.6 and `--materials-clear-blur` 0.2 (× M: Massimo's 8px and 1px at 14px text), `--materials-frosted-saturate` 1.6, `--materials-clear-saturate` 1.8.
  - **Relief roles** (semantic, 13), the final list: lifted ground, edge, shadow, filter; flush ground, edge, shadow; recessed ground, shadow; floating ground, edge, shadow, filter. Each is `initial` on the root.
  - **Five scopes** after `/* rules */`, each `@scope ([data-material="<id>"]) to ([data-material])` on `:scope, .scope, ui-tier`, each setting all 13 relief roles (a value or `initial`) and nothing else:

    | Material | lifted | flush | recessed | floating |
    |---|---|---|---|---|
    | flat | all unset | all unset | all unset | all unset |
    | physical | bevel (lit top, shaded bottom, half-pixel ring) + h2 cast | well: inset 2 + recess ring + lit lip | the same well | lit top + h4 cast |
    | frosted-glass | face 56% of over-2, clear border, sheen + rim + h2, blur 1.6 M saturate 1.6 | the well, solid | the well | the same with h4 |
    | liquid-glass | face 18%, clear border, brighter sheen + rim + h2, blur 0.2 M saturate 1.8 | the well, solid | the well | the same with h4 |
    | outline | no ground, edge the outline line, no cast | no ground, outline line | unchanged (its colour kept) | its own ground kept, outline line |

  - Flat is "every relief role unset": a surface's property reads `var(--<x>-bg, var(--relief-<relief>-ground, <its own value>))`, so with no `data-material`, or `flat`, every surface falls back to exactly what it drew before. The demo at rest, with its popover open and with its dialog open, and the card sheet, in light and dark, are byte-identical PNGs before and after the layer, with no material and with `data-material="flat"` (Chromium, `shots/*-none-*` and `*-flat-*` against the before shots taken in the scratchpad).
- **31 surfaces read the relief roles** (each its ground and edge private names wrapped, a new `-shadow` property, and on lifted and floating a new `-filter`, drawn as `box-shadow` and `backdrop-filter` on the rule that paints its ground; manifests' defaults, new properties and `tokens` lists follow):
  - lifted (7): `ui-button`, `ui-card`, `div.alert`, `div.empty`, `div.item`, `shell-app-sidebar`, `block-index`'s stage.
  - flush (8): `ui-input`, `ui-number`, `ui-textarea`, `ui-listbox`, `ui-otp`'s boxes, the boxes of `ui-select`, `ui-combobox`, `ui-date-picker`.
  - recessed (1): `ui-slider`'s track (ground and shadow; it has no border).
  - floating (15): `ui-card[level="dialog"]`, `ui-popover`, `ui-menu`, the lists of `ui-select` and `ui-combobox`, `ui-date-picker`'s calendar, `ui-tooltip`, `ui-hover-card`, `dialog.dialog`, `dialog.drawer`, the toast, `div.preview`, `block-nav-menu`'s panel, `block-trigger`'s panel, `block-index`'s card.
  - A quiet `ui-button` sets `box-shadow: none` and `backdrop-filter: none`: it has no face to light (asserted per material in the test). `block-command` no longer writes `box-shadow: none` on its dialog and its combo box, which outranked the dialog's and the box's own shadow; under Flat both are none as before.
  - The `box-shadow: none` the preview, the nav menu's panel and the trigger's panel wrote (the no-shadow decision of 2026-11-23) is now their shadow property, none under Flat. `shell-app` (the page) takes no relief: it is the host everything sits on.
  - New public properties (53): `--<x>-shadow` on all 31, `--<x>-filter` on the 22 lifted and floating; names follow each surface's ground (`--card-dialog-shadow`, `--select-list-filter`, `--slider-track-shadow`, `--block-index-stage-shadow`, `--pattern-toast-filter`, …).
- **`scripts/check.mjs`**: a relief role's default `initial` lets a block line's fallback behind it be the surface's own (`fallbackProblem`); the reach sentinel gives a `-shadow` name a shadow and a `-filter` name a `blur()`, since `3px` is no value of either; the surface tie line's `roleOf` reads through a relief role to the rung behind it.
- **`site/pages.mjs`, `scripts/site-check.mjs`**: the materials sheet prints no Primitives part (its primitives are its constants, each value printed once in Constants), and the geometry figures skip the group.
- **Guides**: `tokens/CLAUDE.md` (the group list, the colour file, a Consume line, an Author line, `tokenKind`); `scripts/CLAUDE.md` (one sentence in the Elevation line, at 67 words). `kit/CLAUDE.md` is at 60 lines and its Properties line at 70 words: unchanged.
- **`docs/vocabulary.json`**: relief and material redefined (no longer "declared only"), and two new terms, relief role and paint role (46 to 48).

## Check lines and their fixtures

Static:

1. `tokens/materials: the manifest matches materials.css` (the existing line, now for 37 constants).
2. `tokens/materials: each of the 5 materials is one scope … the rule bites (12 fixtures)` (`materialProblems`, `scripts/token-schema.mjs`). Fixtures: a length (`padding`) in Physical, a fill (`--fill`) in Outline, a rung (`--color-over-1`) in Frosted glass, Flat with a value, Outline leaving a role to its host, a scope that ends at `.x`, a rule on `:scope` only, Outline's scope gone, the same commented out, a material named `glass`, a relief `raised`, a relief role set on the root. Red first: before the scopes were written, the rule run on the stylesheet reported "flat has no scope …" for all five (a parser fault, fixed before the line went in).
3. `kit: each of the 31 surfaces reads its relief's roles … the rule bites (7 fixtures)`: a button on the floating ground, a card straight to its rung, a popover with no shadow, a dialog whose filter is not the relief's, a text box whose edge reads `--relief-flush-x`, a component stylesheet that names `[data-material]`, a component script that names `[DATA-MATERIAL]` in a comment.
4. The surface tie line and its 7 fixtures, read through relief roles: two fixture strings changed with the block lines they search (the card's ground line and the dialog's border line now hold `var(--relief-…, …)`); the expected messages are unchanged.

Browser:

5. `<engine>: a material never moves a box: the demo's N elements, its popover open, keep their boxes under each of flat, physical, liquid-glass, frosted-glass, outline` (`materialWalk` in `scripts/site-check.mjs`, on the demo in the pages part), with its fixture: a rule that pads a button only under Outline must move boxes, and only under Outline.
6. `<engine>: site: a material never moves a box: the card sheet's N elements …` with the same fixture.
7. `kit/test/materials.test.js` (in `kit/test/suite.js`): per material, in both schemes, a lifted button, a flush text box and a floating card paint their relief's roles, Flat as no material; the nearest `data-material` wins (flat in physical, physical in outline, outline in a scope in frosted glass); a cast in a relief role resolves at its own scope (the button's far layer under Physical drops 0.75 M at 10, 14 and 22px).

Each browser line was red first:
- **The kit test (7):** I set Physical's lifted shadow to `initial`, rebuilt and ran `--only materials`. In Chromium and Firefox, all three tests went red:
  - "light: Physical bevels a lifted button and casts under it (none)";
  - "physical inside outline: … a cast";
  - the scope test, whose button had no layer to read.
  - I then restored the stylesheet byte for byte.
- **The scope test (7, the third):** a scratchpad probe in Chromium declared Physical on `:scope` only. The far drops at 10, 14 and 22px came out 3.75, 3.75 and 3.75px. The real stylesheet gives 0.75, 3.75 and 9.75px, which are 0.75 M of each scope.
- **The box walks (5, 6):** each carries its own fixture, which moves boxes, and only under Outline. The line fails if the fixture moves nothing.

## Proof

- **`npm run build`:** every generated file built.
- **`npm run check:static`:** before the layer, 410 passes, 0 FAIL, 0 skip, four `stale` lines. After the surfaces, 413 passes, 0 FAIL, 0 skip. Those 413 were counted before the guides and the vocabulary changed.
- **The targeted run, after every edit:**
  `node scripts/check.mjs --only button,card,input,number,textarea,select,combobox,date-picker,slider,popover,menu,tooltip,hover-card,pattern-dialog,pattern-drawer,pattern-toast,pattern-preview,pattern-alert,pattern-empty,pattern-item,block-nav-menu,block-trigger,block-index,shell-app,materials,tokens,site,pages`
  - Its static sections: 416 passes, 0 FAIL, 0 skip (before listbox, OTP, the palette and quiet changes; see the last static run below).
  - Chromium 627 passes, Firefox 627, 0 FAIL, 0 skip. They are equal because Chromium's extra garbage-collection line belongs to `ui-field`, which this run does not name.
  - The kit suite, the reach lines (26 items), the conformance lines, the headless and examples lines of every surface touched, the demo and jig lines and every site line all passed in both engines.
  - Exit 1 on one line: `FAIL  webkit: the screen is unlocked, so its test mouse lands where it is sent`. The macOS session was locked (CGSSessionScreenIsLocked), so WebKit was not run.
  - Four `stale` lines: the site, the demo and the jig behind their published copies, and "Affine UI Runs: 4 rows behind the records".
  - PARTIAL RUN, NOT THE GATE.
- **`npm run check:static`, last, after every edit (listbox, OTP, the palette, quiet buttons):** exit 0, 413 passes (410 before the layer), 0 FAIL, 0 skip, and the same four `stale` lines. The browser lines did not run again after these last edits. A probe of `kit/test/index.html?only=materials` in Chromium, Firefox and WebKit then passed all three tests, the quiet-button assertion included. The Chromium screenshots were retaken: none and flat are still byte-identical to the before shots.
- **WebKit is unverified by `check`.** It rendered the Liquid Glass screenshots below and nothing more.

## Screenshots (`shots/`, read)

- The set covers the demo at 1280 under none, flat and each material, in light and dark, in Chromium: at rest (full page), with the popover open and with the dialog open. It also has the card sheet. Liquid Glass is also in Firefox and WebKit.
- **None and Flat** are byte-identical to the shots taken before any edit, in every view and both schemes.
- **Physical (light):** a lit bevel on each button and a soft h2 cast under each card. The popover's h4 cast is faint on light grounds.
- **Physical (dark, card sheet):** the casts grow with each specimen's size, 10 to 22px.
- **Frosted Glass (light):** cards and buttons lose their borders for a lit rim and sheen. The open popover blurs the card edge under it. The primary button takes the rim too, since it is lifted.
- **Liquid Glass (dark, dialog open):** the dialog's 18% face lets the page show through only lightly blurred. The "Share" button behind its heading stays legible through the dialog, so the dialog reads as busy. The same holds in Firefox.
- **Liquid Glass in WebKit:** my script scrolled the page so the popover was out of frame. I read only the page at rest there.
- **Outline (light):** no grounds and a muted line round every card, button and text box. The popover keeps its ground and takes the line; the primary button keeps its accent.

## New sentences (D53)

All of these are mine, not confirmed:
- `materials.css`: its header, each constant's note and the comments above each scope.
- `materials.manifest.ts`: its summary, six rules, three layer descriptions and nine guidance entries.
- The 53 property notes, one sentence per kind: "Its shadow: the <relief> relief's under a material (Physical and the glass materials draw one), none under Flat." and "Its backdrop filter: the <relief> relief's under a glass material, none otherwise."
- The vocabulary's four definitions.
- The two lines in `tokens/CLAUDE.md` and the sentence in `scripts/CLAUDE.md`.
- The comments in `check.mjs`, `site-check.mjs`, `token-schema.mjs`, `lib.mjs` and `pages.mjs`.

## Picks, not confirmed

- **The relief roles' aspect suffix `-edge`**, which `taxonomy.md` flagged as a collision with `--color-edge`: kept, since a relief role is never a colour role's name. The vocabulary's scope note says so.
- **Relief roles are listed in each manifest's `tokens`**, beside the geometry tokens, since the kit line sorts every non-`--color-` token there.
- **The step tie (D80) holds only on the page:** a button in a card is not a rung over the card. The manifest says so, and no check holds it. That is the user's to settle with a later fill-reading material.

- **Flat is "unset", not a value.** Under Flat every relief role is `initial`, and each surface falls back to its own value. Two surfaces of one relief (a button and a card, both lifted) keep different edges (edge and line), and nothing changed anywhere. The cost is that the relief's step (lifted is `--fill-up`, D80) is a word in the manifest's rules and is not drawn. A surface that read `--fill-up` would move a dark button in a card from neutral 2 to 3, as L-065 recorded.
- **No material changes a rung.**
  - The glass faces are over-2 at an alpha for lifted and floating alike, as nowind has them. Massimo's lifted glass uses the host's `--fill-up`, which is a rung read where the role is declared.
  - Outline keeps a floating surface's own ground, where Massimo paints it mid.
  - Outline leaves the slider's track as it is: a line round a track that breaks round its handle would cross the break.
- **The relief of each surface:**
  - lifted: the card, the alert, the empty, the item, the sidebar and the index's stage.
  - flush: the eight text, list and select boxes.
  - recessed: the slider's track.
  - floating: every popup, the dialog, the drawer, the toast, the preview, a card at level dialog, the two panels and the index's card.
  - `shell-app`, the page, takes no relief.
- **13 relief roles, not 16.** Flush has no filter, since what holds typed text stays solid in glass, and recessed has no edge or filter, since the track has no border.
- **The casts:**
  - lifted casts h2; floating casts h4 for popups and dialogs alike. There is one floating relief, so no h3 and no h5 is used.
  - Physical's flush and recessed parts sink into inset 2, with Massimo's ring and lip.
  - The glass materials also sink flush and recessed parts, since Massimo's glass is lit.
  - No pressed sink: a held button keeps its bevel.
- **The paint roles:**
  - They are literals of white and Massimo's shade at his alphas. The plan said "from the colour roles"; only the glass faces and the outline line read roles.
  - Face shading (Massimo's gradient faces) is not ported.
  - The sheen is an inset top glow in the shadow, not a background gradient, so a ground stays a colour that every surface's `background` and the slider's gradient can take.
- **The glass blur is a multiple of M:** 1.6 M for frosted and 0.2 M for liquid. The saturation is a constant.
- **The lens is not built.** It needs an SVG displacement filter that a page supplies, and only Chromium applies one in `backdrop-filter`. Every engine draws the blur.
- **Scope's ending:** `to ([data-material])` matches a nested region of the same material too, which is harmless. In all three engines a root is not its own limit; I probed this before relying on it.
- **New public names** (`--<x>-shadow`, `--<x>-filter`), and the vocabulary's "relief role" and "paint role".
- **`kit/test/`** is taken as inside the brief's `kit` scope (a new test file and its line in `suite.js`), as L-065 did.
- **Outside the scope list, by the brief's "only where a check needs it":** `site/pages.mjs` changed (two lines: no Primitives part, no geometry figures for the group).

## Found

- **The materials' guidance prints nowhere.** The catalog and the token sheets print guidance only for the geometry and motion systems, and for the colour group by id.
- **The engine floor.** `@scope` and unprefixed `backdrop-filter` may be newer than STATE's control floor (Firefox 136, Safari 17.5). I did not look the versions up; an engine without `@scope` draws Flat.
- **Liquid Glass in dark reads busy:** an 18% face over a 0.2 M blur lets the page's controls show through a dialog.

## Now false in `docs/STATE.md`

- "Tokens: ten groups" (eleven since L-061) is now twelve, with materials in `tokens.color.css`.
- "The vocabulary … 36 terms" is now 48.
- The trigger, its panel and the index draw no shadow "in today's theme". That is still true under Flat, but each can now cast under a material.
- "Components: … The kit is headless" stays true. Each of the 29 surfaces has one or two new properties, so the counts of properties in any record are behind.
- `tokens/manifest.ts` still says relief and material are "declared only" and "L-062 fills them" (its axes comment and the `RELIEFS` and `MATERIALS` comments). The file is outside this layer's scope, so I left it.

## Not done

- **No Settings control or site tab for a material** (step 4 of the plan). A page sets `data-material` by hand.
- **The lens** (said above), **the pressed sink** and **face shading**.
- **`kit/CLAUDE.md`** names no relief role: it is at 60 lines and its Properties line at 70 words.
- **`tokens/manifest.ts`'s stale comments**, which are outside the scope.
- **WebKit** in `check`, because the session was locked. A scratchpad probe ran in WebKit headless instead: the three materials tests passed, and so did the box walk (1198 demo elements with the popover open, 0 moved; the fixture moved 79; the card sheet's 596 elements, 0 moved).
- **The full check.** As "How to finish" says, it did not run.
- **Surfaces that keep their own paint under every material** (not converted, not reliefs here): the marks of `ui-checkbox`, `ui-radio`, `ui-switch`; `ui-tabs`' list rule, `ui-calendar`'s today ring, `ui-carousel`, `ui-avatar`, `ui-progress`, `ui-spinner`, `ui-upload`, the trigger's handle; the patterns badge, count, grid, skeleton, story, table, tag; `shell-app` (the page). Under Outline or glass these keep their grounds and lines.
- **The box walk does not test:** dark, other widths, a hovered or pressed state, or the dialog or drawer open. On the demo it covers the popover open inside its card.
