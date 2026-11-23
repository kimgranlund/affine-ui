# mark-sizes: the result

Status: record. 0.32.0. The lane's own result; the run's log is `log.md`.

**Decision (the user's, 2026-11-22, for D-next):** a checkbox's, radio's and switch's mark is an icon's drawing: `size` sm, md or lg is `--icon-sm`, `--icon-md`, `--icon-lg`, and with no size it is lg, the slot. A range follows rule N at the same three sizes, accent-filled; a switch's knob is white; the kit's own glyphs are Phosphor bold. **D21, for you:** "ui-icon loads a name from Phosphor's bold weight (`assets/bold/<name>-bold.svg`)": built: `icon.js` loads `<name>-bold.svg`, and the check and the site tolerance were changed by the orchestrator; only the jig's own glyphs were still regular, and `docs/loops/sizes-fix/result.md` makes them bold.

## Tokens (`tokens/small/`), lines in F, at 10 · 14 · 22

| Token | Line | Values |
|---|---|---|
| `--mark-sm` · `--mark-md` · `--mark` (default) | F · 1.5F − 4 · 2F − 8 | 10, 14, 22 · 11, 17, 29 · 12, 20, 36 |
| `--mark-radius-sm` · `-md` · `--mark-radius` | 0.25F · 0.375F − 1 · 0.5F − 2 | 2.5, 3.5, 5.5 · 2.75, 4.25, 7.25 · 3, 5, 9 |
| `--switch-width-sm` · `-md` · `--switch-width` | 2F − 4 · 3F − 12 · 4F − 20 | 16, 24, 40 · 18, 30, 54 · 20, 36, 68 |
| `--switch-thumb-sm` · `-md` · `--switch-thumb` | F − 4 · 1.5F − 8 · 2F − 12 | 6, 10, 18 · 7, 13, 25 · 8, 16, 32 |
| `--range-thumb-sm` · `-md` · `--range-thumb` | 0.5F · 0.75F − 2 · F − 4 | 5, 7, 11 · 5.5, 8.5, 14.5 · 6, 10, 18 |
| `--range-track-sm` · `-md` · `--range-track` (≥ B) | (F − 8)/3 · 0.5F − 4 · (2F − 16)/3 | 1, 2, 4.67 · 1, 3, 7 · 1.33, 4, 9.33 |
| `--range-thumb-width` (≥ 2B) | F − 10 (the inset) | 2 (floor), 4, 12 |

Gone: `--mark-step`. New constants (rule N, named inputs): `--range-thumb-share` 0.5, `--range-track-cut` 8px, `--range-track-parts` 3. "A mark never outgrows the slot" now holds with equality at the default.

## Components
- `size` (sm, md, lg; default lg) on `ui-checkbox`, `ui-radio`, `ui-switch`, `ui-radio-group`, `ui-slider`; value notes: sm and md are lighter marks for dense places. sm and md each have their own properties (a styling rule may not redeclare a private name): checkbox 10, radio 8, switch 14, slider 4. Fallbacks follow (lg mark `1.5em`).
- `radio.css` sizes a radio with no `size` inside `ui-radio-group[size]`, any depth, no script; a radio's own size wins. Limit: a sized group nested in another resolves by source order, not by the nearer group.
- Slider: handle and fill are `--color-accent` (were ink); handle a full pill; height and width unchanged, the whole row takes the press (tested at every size).
- Switch knob: `--switch-thumb-bg` defaults to the literal `white`, not `var(--color-on-accent, white)`: on this tree on-accent is #1c2024 in light (and the check holds its fallback to `black`).
- Tick, select chevron, disclosure caret: Phosphor bold paths, 2.1.1.

## Picks beyond the brief
- A switch or checkbox nested in `ui-input` must be `size="sm"`: the validator's `nests-small-controls` now demands it. The input's rule, an example and a counter-example say so. An unsized (default) switch in an input still fits: track S tall, M from top, bottom and end, at 10, 14 and 22 (tested); it takes no margin, an sm one takes (S − F)/2.
- `cases.js`: a switch at sm and md, checked; a small slider in a 16px scope (in the 17px reach host the sm track is 3px, the sentinel). `harness.js` gained `iconSizes` and `r2`; `kit/test/icons.js` holds the three bold paths.
- The jig: the Mark dial is gone (`importSet` of `/mark/step` was run by the reviewer and returns `["/mark/step: no such constant here"]`, applying nothing); read-outs Mark sm, md, lg; `lines(v)` mark = S; P7 compares md with S (bites when the blend goes above 1, by arithmetic); a row of the three sizes on the canvas.

## Half pixels and measurements
- Every default (lg) mark is whole at every F. md is a half pixel at odd F (15.5 at 13); its centring margin (F − 8)/4 is 1.5 at 14; its corner 4.25, radio dot 7.5, switch radius 8.5 at 14. md at 13px: layout 15.5 box at x 16.25 in all engines; painted 16 wide crisp at scale 1 in all three; at scale 2 Chromium 16, WebKit 15, Firefox 15.5 with a grey-spread border.
- Range: the default track is whole only where F − 8 is a multiple of 3 (2.67 at 12, 4 at 14, 5.33 at 16, 6.67 at 18); the md handle is whole where F is a multiple of 4, a half pixel at the other even sizes, a quarter at an odd one; the handle width sits on its 2px floor at 10px. Default slider, all engines: 14px handle 4 × 10, track 4; 16px handle 6 × 12, track 5.333 (Chromium and WebKit lay it out 5.328); 18px handle 8 × 14, track 6.667 (6.656).
- Contrast, APCA Lc (WCAG): accent on track 9.1 (1.21) light, −38.8 (4.41) dark; on paper 19.1 / −42.1; on bench 20.8 / −41.4. White knob on track −12.7 light, −104.1 dark; on accent −25.6 light, −64.6 dark. The colour manifest's bench/track and bench/accent knob pairs should become white on track and white on accent (bench measures −10.8, −23.7 light; 0.0, 43.3 dark). Not added: tokens/color is another lane's.

## Not done, blocked on scripts/
- Both items above were done by the orchestrator after this lane; nothing is left blocked on `scripts/`.

## Guide sentence (proposed, kit/CLAUDE.md)
"When a variant changes a length others derive from, give it its own property for each: a styling rule may not redeclare a private name."
