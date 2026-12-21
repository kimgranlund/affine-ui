# Q29: what a theme is, a draft

Status: record.

Drafted by the orchestrator on 2026-11-26 at the user's request ("Draft a definition"), for the user to react to. Answered on 2026-11-26 but for question 6 (D75, D76): inputs only; a shadow is a theme's choice; both schemes always; materials are edge, ground, blur and elevation, set by one of five materials (Flat, Physical, Liquid Glass, Frosted Glass, Outline; D77); faces per theme; first themes "Affine" and colour-only family swaps. Question 6 (tiers) is open; nothing is built. The user's words, 2026-11-26: "A theme is Colors, Geometry, Typography, Materials, Motion, etc. We may need to define this more first."

## The definition

**A theme is a named set of values for the system's inputs, and nothing else.** The inputs are what D27 already calls them: the constants each token group names, each with its reason, and the colour source's choices. Everything derived (every length, type size, radius, gap) follows from them by the formulas, so a theme cannot break a rule the system holds, and components never change per theme: a component reads tokens, a theme sets inputs.

A theme may **not** add a token, change a formula, or point a role at another step. Those are the system, changed by a decision and a layer, as today.

Two things a theme is **not**:
- **The scheme** (light, dark, system): every theme has both, and the reader picks one, as the Scheme setting does now.
- **The text size** (F): the reader's setting, the zoom (D71). A theme sets how lengths follow F, never F itself.

## What a theme sets, by system

| System | Inputs a theme may set (today's names and defaults) | Not a theme's |
|---|---|---|
| Colour | which source family each of the six role scales takes, in light and in dark (today: neutral slate / sand, accent sky / blue, critical red, warning amber, success green, information blue); the source's gamut once L-059 lands | the role-to-step map (D26), the pairs |
| Geometry | control: `--slot-slope` 2, `--slot-offset` −8px, `--mg` 1, `--margin-offset` −1px, `--gutter-factor` 1, `--row-gap-factor` 2, `--row-gap-floor` 4px, `--icon-md-blend` 0.5; radius: `--radius-slope` 1, `--radius-offset` −6px, `--corner-factor` 1; levels: six factors; small: `--mark-corner`, the range's three; tiers: the two multipliers and their text steps; shell: sidebar slope and offset, measure factor, popup step count; grid: columns, gutter factor | `--border` (a fixed length, 1px: a theme may set it, but it is the one length not in F; say if it should be fixed) |
| Type | the faces (body, display, mono: `fonts.css`); `--title-step`, `--label-step`, `--subheading-offset`, `--heading-offset`, `--display-offset`, `--type-step`, `--role-gap`, `--text-floor` | the six roles themselves |
| Motion | `--motion-duration` 0.12s, `--motion-easing`, the busy cycles 1s and 3s | reduced motion (the reader's) |
| Materials | **a new group, to define** (below) | |

## Materials: the open part

No group holds materials today, and the user decided "no shadow" for the trigger, its panel and the index (2026-11-23). A first reading: materials is **how a surface is drawn beyond its colour**: whether a surface has an edge line or none, a flat ground or a tinted one, an elevation (none by the current decision), a blur behind a popup. Each would be a constant with a closed set of values, read by the surface patterns (card, dialog, popover, menu) through their token blocks. This needs the user's word before anything else: which of these, and whether "no shadow" is a system rule or only today's theme.

## How a theme is stored and chosen

- **A file per theme**, `tokens/themes/<id>.theme.ts`: its name, one sentence, and only the inputs it changes from the default, each with its reason (D27). The default theme is today's constants and needs no file.
- **Built** into `tokens/tokens.theme-<id>.css` (generated, like the other token files), setting those constants under `:root[data-affine-theme="<id>"]` (`data-theme` stays the scheme's).
- **Chosen** by that attribute on the root; on the site, a Theme field in Settings beside Scheme.
- **The jig** already hands back a change set of constants: that change set is a theme candidate, saved as a theme file.
- **Checked:** a theme file names only existing constants, with values of their kind; every theme's derived lengths stay whole at 10, 14 and 22px ("Do not round": a fractional pixel means a constant is wrong); the site and the demo render under each theme in three engines.

## Questions for the user

1. **Inputs only?** Is a theme limited to the inputs (recommended: the system's rules then hold for every theme), or may a theme also change formulas or the role-to-step map?
2. **Materials:** which aspects belong in it (edge, ground, elevation, blur, others), and is "no shadow" a system rule or a theme choice?
3. **Both schemes:** must every theme have a light and a dark (recommended), or may one be dark only, as the "Dusk" system in the user's named-colour file is drawn?
4. **Faces:** may a theme change the typefaces (and so load fonts), or only the type steps?
5. **The first themes:** which to ship first, for example today's as "Affine" plus a few made from other source families, or the four systems of the user's named-colour file (Paper, Dusk, Signal, Graphite) for colour only?
6. **Tiers:** is the site's unbuilt Tier setting (L-029) part of a theme (the multipliers), or a reader's setting like text size?
