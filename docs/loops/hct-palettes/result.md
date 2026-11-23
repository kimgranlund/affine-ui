# hct-palettes: result

**Built.** `scripts/lib.mjs` reads `tokens/color/source/radix-hct.dtcg.json` (the input, not edited) with `colorSource`, `colorDefaults` and `paletteFile`. `tokens/color/color.css` and its manifest now hold slate | sand, sky | blue and red 11 from it, with the same role-to-step table. `npm run build` writes the optional `tokens/tokens.palettes.css` (31 scales, 1333 names, 75 KB): `--<scale>-1…12` and `-a1…a12` as `light-dark()`, and `-050…950`. It sets `color-scheme` and the two `data-theme` rules itself, so it loads alone. `package.json` exports it and drops `@radix-ui/colors`; the lock file was regenerated offline with `--package-lock-only`, and the shared `node_modules` was not touched.
**Check.** Three lines replace the package line: aliases and bad equal the source (in color.css and in the manifest); `tokens.palettes.css is current`; and it holds every scale's 43 names. The file is also in the static "loads alone" list. The browser test (`kit/test/tokens.test.js`) and the demo's scheme line read their expected values from the source. A new test loads the palette file alone and reads step 9, a9 and 500 of all 31 scales in each mode. Each was made to fail once: a wrong hex; a stale file; a generator line reading `var(--neutral-1)`, which failed "loads alone" and the names line; the two `data-theme` rules removed (dark failed in three engines); the `:root` `color-scheme: light dark` line removed (the new scheme assertion failed in three engines); the remap rule at violet 8 instead of 9 (failed in three engines); tint at step 4 (the roles failed in three engines). The roles test also proves the remap with the palette file: `--accent-9: var(--violet-9)` gives violet 9 in each mode. After restoring, `--only tokens,pages,site` gave 381 pass and 0 FAIL, and the demo, the built demo and the jig loaded clean in three engines.

**Contrast, Lc before → after** (light / dark; * = under, marked):
| pair | before | after |
|---|---|---|
| ink on paper, bench | 99.8/96.2, 101.6/95.5 | 89.7/89.5, 95.6/88.2 |
| ink on tint | 85.3/86.8 | **68.7*** (Q3, new mark) / 75.04 (zero margin) |
| muted on paper, bench | 76.2/60.7, 78.0/60.0 | 78.9/73.0, 84.7/71.7 |
| bad on paper, bench | 70.7/60.8, 72.5/60.1 | 77.4/70.7, 83.3/69.4 |
| on-accent on accent | 78.5/64.6 | 71.6/66.0 (white both) |
| edge on paper, bench | 22.4*/10.7*, 24.2*/10.0* | 36.0/29.1*, 41.9/27.8* (D26 mark: light removed) |
| line on paper, bench | 16.1*/0*, 17.8*/0* | 26.9*/20.9*, 32.7 (light mark removed)/19.5* |
| track on paper, bench | 7.5*/0*, 9.2*/0* | 11.0*/7.3*, 16.8*/0* |
| bench on accent | 23.7*/43.3 | 66.9/41.1 (mark removed) |
| bench on track | 10.8*/0* | 19.3*/0* |
| focus ring on paper, bench | 42.7/26.6*, 44.4/25.9* | 45.9/38.9, 51.7/37.6 (mark removed) |

**Picks, not confirmed.** On-accent is white in both modes (white 71.6 against neutral 12's 31.8 in light, 66.0 against 48.1 in dark). The file is named `tokens/tokens.palettes.css`, so the root rule's glob and `scripts/loop.mjs` already treat it as generated. Alpha steps are `color(srgb r g b / a)` with the source's numbers, no 8-digit hex. The palette file sets `color-scheme: light dark` on `:root`, which overrides a page's own plain `:root` colour scheme set before it. The ramp is one value for both modes. Scales are in source order. No token group or registry entry was added.

**Decision sentence (D32 or next).** The default colours come from the user's export "Radix colors in HCT" (`tokens/color/source/radix-hct.dtcg.json`, an input read only by the build and the check), in place of `@radix-ui/colors`: the same scales and role-to-step table as D26, with new values. On-accent is white in both modes, picked by APCA. Every one of the 31 scales is in the optional, generated `tokens/tokens.palettes.css`; CSS stays the token format (D16).

**Guide sentences for you.** `scripts/CLAUDE.md`: line 15, add `tokens/tokens.palettes.css` to the build list. Line 22: "…each colour alias and `--color-bad` equal `tokens/color/source/radix-hct.dtcg.json`; `tokens.palettes.css` is current, holds every scale and loads alone." Line 51: "slate/sky or sand/blue, from the source". `docs/STATE.md`: the Radix colours and Contrast entries, Q3's figures (replace them with the table above), and Q9 (the package, on-accent `#1c2024`). D26's figures. The demo's first card text (`demo/index.html:87`) still says "the Radix scales". `.claude/settings.json` denies none of the generated token files. `tokens/CLAUDE.md` is done.

**Fallbacks now far from their role (light value):** accent `skyblue` (#3d8ba1), on-accent `black` (now white), focus ring `deepskyblue` (#7e9ba5), tint `paleturquoise` (#bcccd2, nearly grey), edge `lightgray` (#a9a9af; `darkgray` is the near one), line `gainsboro` (#bbbabf), bad `crimson` (#961c28), muted `dimgray` (#4d4d53).

**To use another scale:** link `tokens/tokens.palettes.css` after `tokens/tokens.color.css`, then write `:root { --accent-9: var(--violet-9); }` (each step it needs), or read `var(--violet-a3)` or `var(--violet-500)` directly.

**Stale lines:** the demo page prints `stale` because its colours changed. The jig page's `stale` line is not from this lane: its palette is its own and holds none of the new hex values. Republishing both is yours. No `.gitattributes` exists.
