# L-058: Hover and press looks from the scales' own rule, drawn by every interactive component; swatch labels readable on every step

Status: record.

Why: in D69 the user asked "Size by state" to "also show hover, press and focus" (`docs/loops/picks-review/result.md`, `matrix-rows`). L-057 built those rows, and they draw exactly as the rest row: the orchestrator found that no kit component has a `:hover` or `:active` rule (a grep of every `kit/components/*/*.css`: hover 0 and active 0 everywhere but the calendar's three hovers), so a person pointing at or pressing a button sees nothing change. The kit draws focus, `aria-pressed` and active items, never hover or press. The looks are not a free pick: the colour source's own published rule (Radix Colors, "Understanding the scale", the guide the user confirmed the role table against on 2026-11-22, `docs/STATE.md`) gives step 3 a component's ground, 4 its hover, 5 its press or selected; step 9 a solid ground, 10 its hover; steps 6 to 8 borders, 8 hovered borders. D27: derive, and name an input once. Also L-057's swatches label every step in ink, unreadable on the dark ones. Not asked by the user in these words beyond D69's request: the orchestrator's pick under the standing goal.

Scope: `kit/components`, `kit/patterns`, `kit/blocks` (stylesheets, manifests, classes only where a state needs a script); `tokens/color` (roles for hover and press, with guidance and pairs, if new roles are the right home); `site`; `scripts/site-check.mjs`, `scripts/check.mjs`, `scripts/token-schema.mjs`; `kit/test`; `demo`; `docs/vocabulary.json`. A file outside it: stop and report a plan defect.

## What to build

1. **Roles first.** Decide where the hover and press grounds live: new colour roles in `tokens/color` (e.g. a hover and a press for the neutral ground and for the accent solid, pointing at steps 4, 5 and 10 by the rule above), or each component's token block reading scale steps. A kit stylesheet may not read a scale step (`check`'s token-schema line), so roles are likely; say which and why. Each role gets `what`, `use`, `on` and pairs as the colour manifest's others do (D62: pairing, not contrast).
2. **Every interactive component draws them**, through its token block (D25: a private name per state, `--<id>-hover-<role>`, `--<id>-press-<role>`, with a public name a page may set): buttons of each variant, menu items, options, tabs, tree items, toggle group members, disclosure summaries, the calendar's days, the select and combobox boxes, the slider and switch thumbs, upload's button, the index row (already tinted on hover: keep it consistent), and any other that takes a press. Hover only under `@media (hover: hover)` so touch does not stick; press on `:active` (and `:state(...)` where a script presses, e.g. keys); a disabled control draws neither. Forced colours keep the system's look.
3. **The manifests** list the new properties and states (`check` compares manifest, class and stylesheet); the reach lines reach each new name. Tests in three engines with trusted input (`drive`): hover changes the ground to the hover role, press to the press role, disabled to neither, under touch emulation hover does not stick (if `drive` cannot emulate it, say so).
4. **The matrix** then shows the difference: L-057's hover and press rows drive real input. If a row cannot hold its state for a static view, it may set the rest properties to the state's own (`style="--button-bg: var(--_button-hover-bg)"`, the kit's names), said in the row's caption; never a class the kit does not have.
5. **Swatch labels.** On L-057's colour sheet each step's label reads on its swatch: for a 12-step scale, step 12 on steps 1 to 8 and the scale's contrast colour (or step 1) on 9 to 12, by the same guide; for a tonal ramp, by its own light and dark halves. No measuring (D74); a rule from the scale.
6. Each changed behaviour has a check line red first.

## Proof

- `npm run build`, `npm run check:static`, `npm run check` exit 0; quote the pass count and any `skip` or `stale`. (If WebKit fails at once saying the session is locked, the screen was locked: say so.)
- Screenshots (Chromium, and the button and a menu item in Firefox and WebKit) of the matrix's hover and press rows at 14px, light and dark, and of the colour sheet's swatches; read them.

## Rules

Root `CLAUDE.md` and the guides of the folders you touch. Never edit a generated file. Never open, read or grep `.env` or `.env.example`. Do not commit. Servers you start use neither port 3000 nor 8080. Write `result.md` beside this brief: the roles and steps chosen, every new sentence (D53), picks not confirmed, what is now false in `docs/STATE.md`, what was not done.
