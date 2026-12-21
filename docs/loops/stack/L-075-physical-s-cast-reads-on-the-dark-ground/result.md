# L-075 result: Physical's cast reads on the dark ground

Status: record.

Built in the main checkout, uncommitted. Screenshots, the shot script (`shots/shots.mjs`), a crop helper (`shots/crop.mjs`), a pixel diff (`shots/diff.mjs`) and the logs are in `shots/` beside this file (ignored by git).

**The answer to the brief's question:** a card, a popup and a dialog separated from the dark ground before this stack layer, by their edge and their rung, exactly as they do under Flat. The new sheen adds a lit top at 14 and 22px and almost nothing at 10px. The cast itself still does not read.

## What was already there

The mechanism the brief names was in the tree before this stack layer. Physical's lifted and floating shadows both open with `inset 0 var(--border) 0 var(--paint-bevel-top)`, a 1px lit top edge. L-067 raised its dark half to white 0.25, and its result already reports "a lit top edge on cards and buttons" in dark.

So "a faint light rim on the top edge" meant something new only as a deeper or softer light. I built it as a **sheen**: a soft inset glow that falls from the top edge into the face. It is top-weighted and inset, and it shows in dark only, which keeps to the orchestrator's pick. There is no outer glow and no change to the ground.

## Changed

| File | Change |
|---|---|
| `tokens/materials/materials.css` | New paint constant `--paint-bevel-sheen: light-dark(transparent, rgb(255 255 255 / 0.1))`, with its reason. Physical's `--relief-lifted-shadow` and `--relief-floating-shadow` gain one layer after the lit top edge: `inset 0 q 2q -q var(--paint-bevel-sheen)`, where q = `--elevation-unit-share` × `--margin` (0.75 M), the same form as the glass sheens. Physical's comment names it. |
| `tokens/materials/materials.manifest.ts` | The constant, its default and note, in the same place as in the stylesheet. It joins the bevel guidance entry, whose `what` now names "in dark only, the sheen under its top edge". |
| `kit/test/materials-sheen.test.js` | New. At 10, 14 and 22px, a Physical `ui-button` (lifted) and a `ui-card level="dialog"` (floating) carry a white inset layer of drop q, blur 2q and spread −q. Its alpha is 0.1 in dark and 0 in light. The cast stays the last layer in both schemes, and Flat draws no shadow. |
| `kit/test/suite.js` | `'materials-sheen'` appended to `FILES`. **This file is outside the literal scope** ("a new test file of your own only"), but `check` fails on a test file not in `FILES` ("runs nowhere"). It is one line; drop the test and this line together if the scope must hold. |

### Values, each an input (D27)

- **0.1 white in dark.** A first trial at 0.08 with an extra all-round inset ring at 0.06 brightened the whole edge. I dropped the ring because it was not top-weighted. At 0.1 alone the sheen shows at 14 and 22px and stays faint.
- **Transparent in light**, where the h2 and h4 casts read.
- **q deep, over 2q**, from the glass sheens' shape, so it scales with the scope (0.75 M).
- The constant sits in `tokens/materials`, not elevation: the casts are generated in `scripts/lib.mjs`, out of scope, and L-067 found that the dark budget changes nothing visible.

## What did not change (byte-identical screenshots, Chromium)

`shots/shots.mjs` was run before any edit and after the final edit. It shoots each of none, flat, physical, frosted-glass, liquid-glass and outline at 10, 14 and 22px, light and dark, for:
- the demo's form;
- the demo's dialog open;
- the demo's popover open;
- the Materials tab.

Physical in dark was also shot in Firefox and WebKit at 14px.

- **100 of 122 pairs are byte-identical.** That covers every light Physical shot and every shot under none, frosted, liquid and outline.
- **20 differ, as intended:** Physical dark at each size and engine (form, dialog, popover), and the Materials tab in dark, which holds a Physical row.
  - On the tab, at 10, 14 and 22px, about 3,340 pixels change, by at most 9 of 255, all inside the Physical strip. At 22px the box is y 448 to 586 and the strip runs from 427 to 619, so no other material's strip moved.
- **2 differ, unsteady:** flat, dialog, 22px, light and dark.
  - Each differs in 22 or 23 pixels inside a 14 × 20 box at (124, 535), the search icon of a text box behind the dialog.
  - A third run (`again-*`) matched the after shots in dark and the none shots in light. Before, flat and none at 22px dark were identical.
  - The icon's frame flickers between runs, as L-067 saw on the same view. No material reads that icon.

## What I saw (read, not only diffed)

Crops: `shots/cmp-*.png`. Pixel diffs (max channel change, out of 255), before against after, under Physical in dark:

| View | Changed pixels | Max change |
|---|---|---|
| dialog, 10px | 989 | 4 |
| dialog, 14px | 6,507 | 9 |
| dialog, 22px | 23,923 | 12 |
| popover, 14px | 12,632 | 9 |

- **A card** separated from the ground before, by its edge and its rung. That is unchanged. It now carries a faint lighter band under its top edge at 14 and 22px, so it reads lit from above. At 10px the band is under a pixel deep (q = 0.75px) and hard to see.
- **A popup** (the popover over its card) now shows the same lit top. It separates from the card under it by its edge and rung, as before, and a little more by the sheen.
- **The dialog** at 22px has a soft lit top that is plainly visible in a zoomed crop and faint at full size.
- **Firefox and WebKit** at 14px look the same as Chromium.
- **The cast itself still does not read** on the dark ground, and nothing here makes it: black on neutral 1 stays black. The sheen is light from above standing in for it.

**Whether this is "reads" is for the user.** The effect is faint by the brief's word, and at 10px it is almost nothing.

## Proof

- **Red first** (`shots/red-first.log`): with the original `materials.css` and manifest restored and rebuilt, `node scripts/check.mjs --only materials-sheen` failed the new test in Chromium, Firefox and WebKit, at "10px, dark: a Physical ui-button has a white sheen at 0.1". The same run also failed "kit/blocks/command: the manifest matches …", on property order. That FAIL comes from the other builder's mid-edit palette work and not from this stack layer.
- **A fault of my own test, fixed:** in light, the sheen layer's colour computes as `rgba(0, 0, 0, 0)`, not as transparent white. The test first required white in both schemes. It now finds the layer by its lengths and requires white at 0.1 in dark and alpha 0 in light. The dark assertion, which is the red-first one, is unchanged in effect. That it is still red against the original stylesheet I know by reading the test, not by a rerun: the original has no inset layer of those lengths.
- **`npm run build`:** exit 0 (`shots/build-final.log`).
- **`npm run check:static`** (`shots/static-final.log`): exit 1, 427 passes, 0 skip, one FAIL.
  - The FAIL is "kit/blocks/command: the manifest matches command.js, command.define.js and command.css", properties out of order. It is the other builder's palette work, mid-edit, and none of my files.
  - It printed four `stale` lines: the site, the demo, the jig and the Runs board.
- **`node scripts/check.mjs --only tokens,materials,materials-sheen,pages,site`** (`shots/only-final.log`, on a tree I did not touch during the run): exit 1, 734 passes, 0 skip.
  - **Chromium and Firefox:** 105 passes each, 0 FAIL. The new sheen test passed in all three engines.
  - **WebKit:** 93 passes and 12 FAILs, every one a site wiring line ("… ran to its end"), each a `page.click` timeout waiting for `#site-bar-settings` or a Settings `ui-select`.
    - During that run the macOS session became locked: `CGSSessionScreenIsLocked` read true afterwards. The run's lock line passed at its start. This is the known locked-screen WebKit mouse fault.
    - In the run before, 20 minutes earlier on the same files of mine, the same WebKit site lines all passed (`shots/only-1-test-edited-midrun.log`). That earlier run's one FAIL was Chromium loading my test before the fix above; Firefox and WebKit loaded the fixed test and passed it.
    - These WebKit lines touch neither materials nor the Physical dark scheme. Their failure is consistent with the locked screen; the cause is not proven, and WebKit's site lines are unverified in the final run. The screen was still locked afterwards, so I did not rerun.
  - The static sections of this run passed: the command-block FAIL seen in `static-final.log` was gone by then.
- **After the runs above** I changed one sentence (the manifest's primitive layer: "… after massimo-v4's materials.ts but the bevel's dark sheen (L-075) …") and rebuilt. `npm run check:static` was then run again (`shots/static-final-2.log`): exit 0, 428 passes, 0 FAIL, 0 skip.

## Found

- **A plan defect, built past:** the scope allows "a new test file of your own only", but `check` fails on a test file not in `FILES` in `kit/test/suite.js`. That file is not in the scope. I added the one line, which was my choice. To undo it, drop the line and `kit/test/materials-sheen.test.js` together.
- **The mechanism the brief names already existed** (L-067's lit top edge at 0.25 in dark). The sheen is a deeper, softer light from the same edge.
- **No `docs/decisions.md` entry** records the new constant, which `tokens/CLAUDE.md`'s "Change a constant" asks for. That file is outside the scope; the orchestrator writes it.

## Picks, not confirmed

- A sheen (a soft inset glow) rather than a stronger edge line, since the line already existed.
- The value 0.1 in dark, transparent in light.
- Lifted and floating both take it. Buttons are lifted, so they take it too.
- The name `--paint-bevel-sheen`.

## Now false in `docs/STATE.md`

- **Cleanup (L-067)**: "Left: Physical's cast on the dark ground is still faint (black on a dark rung cannot read; a lit halo or a lighter ground would be a design call)". The cast is still faint, but a dark-only sheen under the top edge now stands in for it (L-075; the user has not confirmed the pick).
- **Materials (L-062)**: "20 paint roles" is now 21.

## Not done

- The Materials tab's sentence for Physical (`site/copy.mjs`, "a bevel and a cast on what is lifted or floats") does not mention the sheen. It is outside the scope and still true.
- No full `npm run check`, as "How to finish" says.
