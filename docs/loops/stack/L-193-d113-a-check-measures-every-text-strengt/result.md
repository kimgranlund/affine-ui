# L-193: D113, a check measures every text strength on every ground

Status: record.

## What changed

- `scripts/lib.mjs`: `apcaLc` (APCA 0.0.98G, sRGB), `oklchToSrgb` (clamped, not rounded), `roleSrgb` (a role followed through the colour manifest's defaults to a step, read from each source file's `srgb.oklch`, the sRGB boards, as the "Affine Text Intensities" page measured) and `strengthMeasure(group, src)`, which returns every measured row and the problems.
- `tokens/color/color.manifest.ts`: three new keys on the group, beside `contrast`: `strengths` (the five roles with a `target` and a `reason`: strong 75, ink 60, muted 45, faint 30, disabled `{ below: faint }`), `strengthScopes` (a ground that redefines a strength in its own scope: `{ ground, strength, step }`; empty, since no kit scope redefines a text role) and `strengthAccepted` (a miss left to the user: `{ strength, ground, scheme, reason }`; four entries). `tokens/manifest.ts` (outside the scope) does not type the keys; nothing at run time reads its types, so `check` passes, but the type wants them (see below).
- `scripts/check.mjs`: one real line and four fixture lines in the tokens section. The real line measures every strength on every ground the `contrast` list pairs it with (kind body or text), 70 cells, both schemes, and passes while each meets its target, its ground's scope redefines it to a step that meets it, or the manifest accepts the miss. An accepted miss that no longer misses is red.

## The measured table (APCA Lc, today's default palette, light slate / dark sand)

| Strength (target) | Scheme | under-2 | under-1 | mid | over-1 | over-2 | tint | track | hover | press |
|---|---|---|---|---|---|---|---|---|---|---|
| strong (75) | light | 74.5 | 81.5 | 87.9 | 93.4 | 93.4 | 81.6 | | 74.5 | 66.8 |
| strong | dark | 90.4 | 90.4 | 90.4 | 89.0 | 86.0 | 85.7 | | 81.3 | 75.3 |
| ink (60) | light | 65.4 | 72.5 | 78.8 | 84.3 | 84.3 | 72.5 | 65.4 | 65.4 | 57.8 |
| ink | dark | 77.1 | 77.1 | 77.1 | 75.7 | 72.7 | 72.4 | 67.9 | 67.9 | 62.0 |
| muted (45) | light | 54.2 | 61.3 | 67.6 | 73.1 | 73.1 | 61.3 | | 54.2 | 46.5 |
| muted | dark | 63.8 | 63.8 | 63.8 | 62.4 | 59.4 | 59.1 | | 54.7 | 48.7 |
| faint (30) | light | 32.5 | 39.6 | 45.9 | 51.4 | 51.4 | | | | |
| faint | dark | 39.7 | 39.7 | 39.7 | 38.3 | 35.3 | | | | |
| disabled (below faint) | light | 22.9 | 29.9 | 36.3 | 41.7 | 41.7 | | | | |
| disabled | dark | 30.1 | 30.1 | 30.1 | 28.6 | 25.6 | | | | |

The grounds are those the `contrast` list pairs each strength with (faint and disabled on the five rungs only; ink also on track). Disabled is below faint on every ground (by 9.6 to 9.7 in light, 9.6 in dark under-2 to over-2). Placeholders and chevrons (faint) and every muted text meet their targets everywhere.

## The misses on today's default palette (four, all light)

| Strength on ground | Lc | Target | What was done |
|---|---|---|---|
| strong on under-2 | 74.5 | 75 | Accepted in the manifest, left for the user. Step 12 is the darkest step; the ground is neutral 4. 0.5 short of a target that is the orchestrator's pick (D113, not confirmed): lowering it to 74 clears this and hover. |
| strong on hover | 74.5 | 75 | Accepted, same as under-2 (hover is neutral 4 too). |
| strong on press | 66.8 | 75 | Accepted, left for the user. No step is darker than neutral 12, so no scope redefinition can meet it: the target or the ground (neutral 5) is the user's to change. |
| ink on press | 57.8 | 60 | Accepted, left for the user. A scope that sets neutral 12 on a pressed ground would meet it (66.8), but no kit stylesheet does, and a manifest scope with no CSS behind it would claim what the page does not do. |

Not a `skip` line: a `skip` fails the gate's rule, so the four are named in the line's detail ("accepted, left for the user: ...") and in `strengthAccepted` with a reason each. The line goes red the moment one of them stops missing, so the list cannot go stale.

## Fixtures (each runs inside the check)

- A palette value moved (slate light 11 to an L 0.75 grey): ink on the mid rung misses, the line's measure reports it red; the real palette does not. Green on the real tree.
- A ground moved (tint to accent 6, no scope, nothing accepted): muted misses and the problem names the ground and says it does not redefine it. Red.
- The same ground with `strengthScopes` setting muted to neutral 12 on tint: no problem on tint, and a row is marked scoped and met. Green.
- A scope whose step does not meet (ink on tint redefined as neutral 8): still red, naming the scope step.
- An accepted miss that does not miss (ink on mid) is red ("meets its target: delete the entry"); disabled held below ink instead of faint reports no problem (disabled sits below ink everywhere).

## Not verified

- No browser: the values are read from the source files and the manifest, not from a drawn page. A role the kit paints text on that the `contrast` list does not pair is not measured, and no check proves every stylesheet's text sits on a listed ground beyond the existing role-pairing line (D62).
- Alpha steps, sRGB gamut mapping beyond a clamp (the sRGB boards' values are in gamut, so nothing clipped in the 70 cells that was read) and the P3 default's own pixels: the P3 file's values are the P3 boards', and only the sRGB boards were measured, as the page did.
- Strong's target 75 is the orchestrator's pick. The mutation checks (a fixture each) were run in the check itself; no deleted-code mutation was run.
- `tokens/manifest.ts` (outside scope) does not type `strengths`, `strengthScopes`, `strengthAccepted`.

## Sentences for the orchestrator

`scripts/CLAUDE.md`, where it says `check` measures no contrast: "Since L-193 (D113) a line measures APCA Lc (0.0.98G, sRGB) of each text strength in the colour manifest's `strengths` on every ground its `contrast` list pairs it with, in both schemes, from the source files (`strengthMeasure` in `scripts/lib.mjs`); a miss is red unless the ground redefines the strength (`strengthScopes`) at a step that meets it or `strengthAccepted` names it with a reason, and an accepted miss that stops missing is red. Fixtures move a palette value, move a ground, scope it, and scope it too low."

`tokens/CLAUDE.md`, where it says nothing measures contrast: "Text strengths have a named target each in the colour manifest (`strengths`, with its reason); `npm run check` measures them on every paired ground. When you move a step or a ground, read the line: a new miss is fixed by a scope that redefines the strength (`strengthScopes`, with the CSS that does it) or accepted, with a reason, for the user."

Also for `tokens/manifest.ts`: add `strengths`, `strengthScopes` and `strengthAccepted` to the group type, and `ContrastPair`'s comment ("`check` judges no contrast") is no longer true.
