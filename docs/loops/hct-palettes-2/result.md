# hct-palettes-2: result

The user's second export ("updated colors") replaces `tokens/color/source/radix-hct.dtcg.json`. It has the same shape and 31 scales; 2,013 of its 2,077 values changed. Changes in this lane:

- `tokens/color/color.css` and `color.manifest.ts` take the new hex values for the 24 aliases and `--color-bad`. The scales and the role-to-step table are unchanged.
- `npm run build` rewrote `tokens/tokens.palettes.css` and the other generated files.
- The tests read their values from the source, so none needed an edit.

**On-accent** is still white in both modes, by the APCA pick against the mode's neutral 12:
- Light: white 77.7, neutral 12 31.1.
- Dark: white 54.9, neutral 12 39.0. White is now under 60 here.

**Marks that moved** (both `known: { question: "Q3" }`):
- Ink on tint now has `modes: ["light", "dark"]`. Dark measures 74.97 against the 75 needed for body text.
- On-accent on accent gets a new mark, `modes: ["dark"]`.

No mark came off, and no threshold changed.

**Contrast, Lc, light / dark: first export → second** (* = under, marked):
| pair | first | second |
|---|---|---|
| ink on paper, bench | 89.7/89.5, 95.6/88.2 | 87.8/90.2, 93.6/88.8 |
| ink on tint | 68.7*/75.04 | 67.0*/74.97* |
| muted on paper, bench | 78.9/73.0, 84.7/71.7 | 78.6/77.1, 84.4/75.7 |
| bad on paper, bench | 77.4/70.7, 83.3/69.4 | 76.4/75.1, 82.2/73.7 |
| on-accent on accent | 71.6/66.0 | 77.7/54.9* |
| edge on paper, bench | 36.0/29.1*, 41.9/27.8* (D26) | 36.4/29.9*, 42.1/28.5* (D26) |
| line on paper, bench | 26.9*/20.9*, 32.7/19.5* | 27.1*/21.4*, 32.8/20.0* |
| track on paper, bench | 11.0*/7.3*, 16.8*/0* | 11.2*/8.0*, 17.0*/0* |
| bench on accent | 66.9/41.1 | 64.8/50.1 |
| bench on track | 19.3*/0* | 19.5*/0* |
| focus ring on paper, bench | 45.9/38.9, 51.7/37.6 | 45.7/40.0, 51.5/38.6 |

**Jig: skipped.** `jig/jig.src.html` in this tree does not yet have the comment "The kit's default roles (tokens/color/color.css, D34)", so its palette literals were not touched.

**`docs/STATE.md`:** I wrote the new figures into Q3, keeping its head exactly "(asked 2026-11-22; blocks nothing)". The D34 entry now records the update of 2026-11-23 with the user's second export.

**Still yours:** republish the demo page, which prints `stale`. Two named fallbacks are now further from their role: accent `skyblue`, where the role is #007e99, and on-accent `black`.
