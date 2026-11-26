# L-060 result: headless fallback colours from the user's Medium chroma and Neutral lists

Status: record.

## What changed

- Three fallback names were off the user's lists (the 40 of "Medium chroma" and the 11 of "Neutral", `Named CSS Color Tonal Palettes`). Replaced by role, in every stylesheet and manifest of `kit/components`, `kit/patterns`, `kit/blocks` and the colour manifest's notes (80 files, plus `kit/manifest.ts`'s sentence):
  - `var(--color-critical, crimson)` to `indianred` (32 uses).
  - `2px solid deepskyblue` (the focus ring) to `2px solid steelblue` (68 uses; `--focus-ring`'s note says so).
  - `var(--color-accent, skyblue)` to `cornflowerblue` (40 uses; Sky-era, since the accent is Blue in both schemes, D79).
- `scripts/check.mjs`: a named-colour block (three lines, one fixture line): every named colour in a declaration of a kit stylesheet (var() fallbacks, shorthands, `light-dark()`; comments, strings, `url()` and custom-property names skipped) is on the union of the two lists; the colour manifest's `fallback:` notes likewise. The lists and the full CSS name set are constants in the file, with the user's pages named in the message, so no file under `_shared` is read at check time. `grey` spellings of the listed grays pass. Ten fixtures, each shown red before the replacement (the first run failed on `crimson`, `deepskyblue`; the fixtures: off-list in a fallback, in a shorthand, in `light-dark()`, in a manifest note, in the focus ring's note; listed name in a shorthand, `dimgrey`, name only in a comment, name in a custom property's name, a listed note: all pass or fail as named).
- The box fixture in `check.mjs` (`ui-box`, headless line fixtures) says `steelblue` for its ring, since the token-block rules tie it to the colour manifest's note.
- `kit/CLAUDE.md`: a "Headless colours" line (the file had no sentence on fallbacks); to stay inside 60 lines "Known gaps are in `docs/STATE.md`." moved into the "Rules" line.

## Every named-colour fallback found, by role

Grep of every stylesheet, manifest and script in `kit`, `tokens`, `scripts`: chromatic ones and their roles.

| Name | Role | On a list | Uses |
|---|---|---|---|
| cornflowerblue (was skyblue) | accent, on-accent grounds, fills, caret, thumb, dots | Medium | 40 |
| cadetblue | accent-hover | Medium | colour manifest only (note) and 33 grep hits in tokens' own files |
| paleturquoise | tint (selected ground) | Medium | 21 |
| indianred (was crimson) | critical | Medium | 32 |
| darkgoldenrod / seagreen / steelblue | warning / success / information (patterns) | Medium | 10 each |
| steelblue (was deepskyblue) | focus ring | Medium | 68 |
| white, whitesmoke, black, gainsboro, silver, lightgray, darkgray, dimgray, gray | neutrals | Neutral | many |

The grep found no other off-list name: the two the brief expected, plus `skyblue` as the Sky-era accent.

## Choices, with distances

The role's colour is the source family's sRGB-board step in light (`tokens/color/source/radix/<family>.json`, `srgb.oklch`), converted to sRGB and to HCT (CAM16, default viewing conditions, my own code; the chroma and tone of four Medium names came out as the user's page prints them: skyblue 36 / 79, salmon 54 / 67, steelblue 40 / 52, teal 39 / 48). The candidates are the 40 names with the H, C and T the user's `Medium.dc.html` prints. Reading A: hue distance in degrees first, tone distance breaks ties (taken strictly). Reading B: the role's hue sector on the user's board first, then nearest tone within it. Both give the same first pick for the three roles changed.

| Role (light step) | HCT H / C / T | Pick | Runner-up (A: dH, dT) | Pick (dH, dT, dC) |
|---|---|---|---|---|
| accent (blue 9) | 258.1 / 65.6 / 59.1 | cornflowerblue | steelblue (10.1, 7.1) | 6.9, 2.9, 14 |
| focus ring (blue 8) | 253.4 / 38.9 / 56.5 | steelblue | cornflowerblue (11.6, 5.5) | 5.4, 4.5, 1 |
| critical (red 11) | 20.2 / 65.0 / 27.4 | indianred | lightcoral (1.2, 38.6), salmon (5.8, 39.6) | 0.2, 25.6, 11 |

Tone distances are large for critical because step 11 is a dark red and no Medium name is darker than T 53 in that hue sector; nothing measures contrast (D74).

Not changed, for the lead to decide (the brief names only the three; both are on the list but Sky-era):

| Role | Now | HCT | Nearest by A | Nearest by B |
|---|---|---|---|---|
| accent-hover (blue 10) | cadetblue H200 T61 | 261.9 / 59.7 / 45.7 | cornflowerblue (3.1, 16.3), then steelblue (13.9, 6.3) | steelblue (13.9, 6.3) |
| tint (blue 5) | paleturquoise H198 T90 | 252.1 / 38.7 / 76.2 | steelblue (4.1, 24.2: too dark for a ground) | skyblue (26.1, 2.8), lightskyblue (15.1, 3.8) |

Status roles are right already: warning darkgoldenrod (dH 0.6), success seagreen (A: mediumseagreen 0.8 and seagreen 0.8, same hue; B: seagreen by tone), information steelblue (A: cornflowerblue 1.7; B: steelblue by tone, dH 15.3; unchanged).

## Picks, not confirmed

- indianred for critical over salmon and lightcoral (both readings agree; the tone gap is the price).
- steelblue for the focus ring is also information's fallback and cornflowerblue the accent's; headlessly a ring on a primary button is steelblue on cornflowerblue.
- "Hue then tone" read twice (above); the check holds the lists, not the picks.
- The grey spellings pass; the check does not scan `kit/test` or `site` stylesheets.
- `--color-on-accent`'s fallback stays `black` (on both lists) though the role is white since L-041; not named by the brief.

## Plan defects and out-of-scope sentences (not edited)

- `site/stories/colour-by-role.mjs` lines 25 and 26 quote `button.css`'s line with `skyblue`; `site-check` fails: "colour-by-role code "A primary button's ground, do" is not in kit/components/button/button.css". Fix: in those two lines write `cornflowerblue` for `skyblue` (line 25, the do-not sample, is only a sample; line 26 must match the file).
- `site/pages.mjs` line 194: the comment says "sky contrast" (Sky is gone from the accent, D79).
- `docs/model.md` line 117: says the focus ring's fallback is `2px solid deepskyblue`.
- A Q29 reference FAIL in the `records` section showed in my two static runs and was gone in the later `--only` run (another session edited `docs/STATE.md`); not mine.

## Proof

See the report: `npm run build` ok; `check:static` red only on the story quote and (earlier) Q29; `--only button,input,checkbox,radio,pattern-badge,pattern-alert,pattern-status,pages`: 725 pass, 1 FAIL (the story quote), no skip. Screenshots in `shots/` (read, Chromium, the demo with the token files aborted, 900px): `demo-notokens-chromium-900-error-focus.png` shows the required email field after a blur and a return to it: steelblue ring (computed `2px solid rgb(70, 130, 180)`), indianred border (`rgb(205, 92, 92)`) and message. `headless-chromium-640-focus-button.png` is a smaller page of the kit's CSS alone: the primary button's ground `rgb(100, 149, 237)` (cornflowerblue). That page's input would not take typing, so its error and focus shots (`-error-focus-input.png`) show no state; ignore them.

## Now false in `docs/STATE.md`

- "Eight named fallback colours sit far from their role (`docs/loops/hct-palettes/result.md`)" and "the headless fallbacks darkgoldenrod, seagreen and steelblue, until the user's list of named colours is read": the list is read (the three are on it); crimson, deepskyblue and skyblue are replaced.
- `docs/model.md` line 117 (above).

## Not done

- Accent-hover and tint fallbacks (above); the story, `pages.mjs` comment and `model.md` (out of scope).
