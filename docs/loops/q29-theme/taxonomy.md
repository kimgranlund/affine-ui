# A unified taxonomy for roles, surfaces and layers: options

Status: record.

Written by the orchestrator on 2026-11-26 at the user's request ("research and evaluate options for a more unified and normalized taxonomy system for the roles, surfaces, layers, etc"), from two studies: an inventory of this repo at HEAD (every axis with file and line) and a survey of Material 3, IBM Carbon, Fluent 2, GitHub Primer, Spectrum, Radix's step table, the W3C DTCG format, Nathan Curtis's naming model, and the peer repos massimo-v4 and nowind. Some M3 tone figures and Apple's material names came from recall and are unverified. Nothing here is decided or built. It should be settled before L-062 (materials) starts, since L-062 names relief kinds and roles.

## What is wrong today (the inventory)

- **Roles have no families.** All 20 colour roles are `kind: "role"`; their grouping (grounds, text, lines, accent, status) lives in prose. `hover` and `track` are the same step (neutral 4) with different pairs; four roles (hover, press, edge-hover, accent-hover) are missing from `docs/vocabulary.json`, which also calls on-accent and the status roles "literals" (they read `--accent-contrast` and step 11).
- **Grounds and depth disagree.** Popover, menu, tooltip, toast and every list popup paint **paper** (the page's own ground); card, dialog, drawer, alert, sidebar paint **bench**. The materials plan calls the dialog an "overlay" with the popover, but colour groups it with the card. The index block inverts the card (stage bench, card paper). Nothing ties a container level to a ground, edge or radius: each stylesheet's `_…-bg` default is the only link.
- **Two border roles split by an unwritten rule:** `line` on in-page surfaces, `edge` on floating ones and controls; a card at `level="dialog"` switches from one to the other.
- **Words with many senses.** "Layer" has 8 senses in use (token layer, kit layer, cascade layer, the work stack, plan steps, the top layer, shadow layers, catalog layers), 3 recorded. "Level" 6 (container level, `aria-level`, the card's prop, elevation levels, radius and tier "levels out"). "Tier" 4. "Ground" 5. "Kind" 5. "Role" 5. Level 3 is both Surface and Dialog; `LayerManifest.level` has 7 values, 4 unused; the component `kinds` share five words with the levels but not their meaning (`control` is on 23 components, menus and grids among them).
- **The plan would add collisions:** a relief kind `ground` (giving `--relief-ground-ground`), relief `field` against level and kind `field`, elevation `raised`/`overlay`/`popup` against relief kinds and the `--popup-*` tokens, relief suffix `-edge` against `--color-edge`.

## What the field does (the survey)

Every mature system separates the same axes, and names a token by them in a fixed order, the variable part last:

| Axis | M3 | Carbon | Fluent 2 | Primer | Radix | massimo-v4 | nowind |
|---|---|---|---|---|---|---|---|
| role family | primary, secondary, tertiary, error, neutral | support-*, brand | Neutral, Brand | accent, success … | the scale | primary, secondary | accent-1..4, danger … |
| part painted | role / on-role, surface, outline | background, layer, field, border, text, icon | Background, Foreground, Stroke | fgColor, bgColor, borderColor | steps 1–2 bg, 3–5 component, 6–8 border, 9–10 solid, 11–12 text | fill, fg, border | bg, component, border, solid, fg |
| emphasis | base / container | primary, secondary, helper | 1–4 | emphasis, muted | adjacent steps | muted, quiet, dim | -weak, -strong |
| state | overlay 0.08–0.16 | -hover, -active, -selected | Rest, Hover, Pressed, Selected | -rest, -hover, -active | steps 4, 5, 8, 10 | relief presets | overlay 0.12–0.2 |
| surface depth | surface-container lowest…highest | background, layer-01..03 (contextual) | Background1–6 | default, inset, overlay | 1–2 only | under-2, under-1, mid, over-1, over-2 (+ `--fill-up`/`--fill-down`) | bg, bg-strong |
| elevation (shadow) | 0–5 | none (flat) | 2, 4, 8, 16, 28, 64 | resting, floating | none | chip, raised, popup, overlay, modal | xs–xl |

Two findings matter most. **Depth and shadow are two axes** in every system with shadows (M3, Fluent, Primer, Massimo): a surface's ground says how deep it sits; a shadow says how high it floats, and a material may draw it or not. And **a ground is chosen relative to the host**: Carbon by nesting (layer-01 on background, 02 on 01, capped at three), Massimo by a fixed ladder where each surface exposes `--fill`, `--fill-up`, `--fill-down`, so a part takes one step up or down from wherever it sits, with no nesting cap and no wrapper.

## The criteria

1. **Derived, inputs named once (D27).** A role is a step of a source scale, never a literal; the taxonomy adds no free values.
2. **Checkable.** Every axis is a closed list in a manifest type, and `check` holds pairs (D62), families and the level-to-ground tie.
3. **One meaning per word.** No bare "layer", "level", "tier", "ground", "kind", "role" across axes (the vocabulary's rule).
4. **Works under themes and materials (D75–D77).** A theme sets inputs; a material never moves a box nor changes a ground (Massimo's rule M3, kept).
5. **Cost.** Renames are breaking: they belong in the one 0.34.0 bump (D71), or behind aliases.

## Options

### A. Keep the names, add the missing fields

Give each colour role a `family` (ground, text, line, accent, status, state), write the level-to-ground table into the levels manifest (surface → bench, page → paper …), fix the vocabulary (the 4 missing roles, the 8 senses of "layer"), and make `check` hold them.

- Keeps: every public name; no breaking change; quickest.
- Gives up: depth stays two values (paper, bench) and absolute, so a card in a card, or a popover over a card, has no "one step up"; the plan's relief and elevation names still collide.
- Breaks when: materials and themes need a third depth, or a nested surface.

### B. Radix-step grammar (nowind's shape)

Roles become `--<part>[-<family>][-<strength>]` over the Radix step table: `--bg`, `--bg-strong` (1–2), `--component`, `-weak`, `-strong` (3–5: rest, hover, press), `--border-weak`, `--border`, `--border-strong` (6–8), `--solid`, `--solid-strong` (9–10), `--fg-weak`, `--fg` (11–12), `--on-solid`; a family infix for accent and the statuses (`--solid-critical`).

- Keeps: total derivability (the step table is the grammar, already the source of L-058's hover and press); state as strength; very regular.
- Gives up: today's names (paper, bench, ink, muted …), the four text strengths (quiet and faint have no Radix slot but steps 9 and 10, which Radix calls solids); depth is still two steps.
- Breaks when: a surface needs a third ground; Radix's step meanings are not what a page means by a role.

### C. A surface ladder with relative fills (massimo's shape)

A fixed, signed depth ladder, say `sunk`, `base`, `raised`, `overlay` (or under-1, mid, over-1, over-2), each a ground step per scheme from the neutral scale; every surface sets `--fill`, `--fill-up`, `--fill-down` for what sits in it, so a part (a button, a field, a track) takes one step up or down from its host without knowing its rung. Text, line and accent roles stay as today; grounds become ladder rungs. Elevation (shadow) stays a separate axis, read only by materials that cast.

- Keeps: today's text, line, accent and status roles; derivability (rungs are steps); nested surfaces work at any depth with no wrapper (unlike Carbon); materials and themes get one place to set depth.
- Gives up: `paper` and `bench` as names (aliases to two rungs for one release); a new relative-fill mechanism to learn; the em/var trap (a `var()` resolves where declared) means the fills are declared on each surface, as Massimo does.
- Breaks when: a page needs a ground the ladder lacks (it then gains a rung, a decision).

### D. Contextual layers (Carbon's shape)

Numbered layer sets (`background`, `layer-01..03`, with paired `field-0n`, `border-0n`), chosen by a `Layer` wrapper's nesting.

- Keeps: one token name per role at any depth.
- Gives up: a runtime wrapper and a cap of three; design files and code use different names; no tie to elevation.
- Breaks when: nesting passes three, or markup cannot carry the wrapper.

## Comparison

| Criterion | A fields | B Radix grammar | C surface ladder | D contextual |
|---|---|---|---|---|
| Derived (D27) | yes | yes, most direct | yes | yes |
| Checkable axes | adds them | the step table is the check | adds a ladder and a tie | needs the wrapper's state |
| One meaning per word | fixes prose, keeps collisions in the plan | new words, collisions gone | needs a word list, collisions gone | new words |
| Depth beyond two | no | no | yes, any nesting | yes, to three |
| Fits materials and themes | partly | partly | yes (Massimo's own) | no tie to elevation |
| Breaking | none | every role name | grounds only (aliased) | most names |

## Reading

**C, with A's fields and vocabulary rules, and B's grammar only where Radix already speaks (state).** The ladder is the one option that gives depth beyond paper and bench without a wrapper, it is the model the materials plan is already built on, and it keeps every text, line, accent and status role as it is. Concretely:

1. **Axes, each a closed list in a manifest type:** role family (ground, text, line, accent, status, state); surface rung (the ladder); container level (spacing only: part, control, field, group, surface, dialog, region, page); relief (how a part sits on its host: up, flat, down, over); elevation (shadow height, by the part it serves); material (five, D77).
2. **Ties, held by `check`:** each container level names its rung and its edge role (surface → raised rung, line; dialog → overlay rung, edge); each relief names its step (up = `--fill-up`); a material never changes a rung or a length.
3. **Words:** no bare "layer" (token layer, kit layer, cascade layer, shadow layer; the work stack keeps "layer" only in `docs/loops/stack/`), "level" only for container levels (elevation gets "height" or names), "tier" only for space tiers (the token stack's "three tiers" sentence fixed), relief kinds that collide with nothing (not `ground`, not `field`).
4. **Timing:** the ground renames (paper and bench to rungs, with aliases) ride the 0.34.0 bump (D71); L-062 starts after the ladder is set.

## Questions for the user

1. Which option (A, B, C, D, or the reading's hybrid)?
2. The ladder's rungs and names (Massimo's under-2…over-2, or fewer and named: sunk, base, raised, overlay).
3. Paper and bench: keep as aliases of two rungs, or retire at the bump.
4. The word rules above: adopt as a vocabulary rule `check` holds.
