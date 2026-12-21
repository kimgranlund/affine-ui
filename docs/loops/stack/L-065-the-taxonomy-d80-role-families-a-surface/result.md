# L-065 result: the taxonomy (D80, D81): role families, a surface ladder with relative fills, closed axes and their ties, word rules

Status: record.

## What changed

- **Axes as closed lists** (`tokens/manifest.ts`): `ROLE_FAMILIES` (ground, text, line, accent, status, state), `SURFACE_RUNGS` (under-2, under-1, mid, over-1, over-2), `CONTAINER_LEVELS` (part, control, field, group, surface, dialog, region, page), `RELIEFS` (lifted, flush, recessed, floating), `ELEVATIONS` (h0 to h4), `MATERIALS` (flat, physical, liquid-glass, frosted-glass, outline), each with its type; `TokenGuide` gains `family`, `rung`, `aliasOf`; `TOKEN_KINDS` gains `fill`; `TokenGroup` gains `containers` (`ContainerTie`: level, rung, edge, note). Relief, elevation and material are lists only, for L-061 and L-062. `kit/manifest.ts`: `LayerManifest.level` is `ContainerLevel` (eight values, dialog added; it had seven, four unused).
- **The ladder** (`tokens/color/color.css` and its manifest): five rung roles of family ground, each two neutral steps, and the page's fills.

  | Rung | Light | Dark | Painted by |
  |---|---|---|---|
  | `--color-under-2` | neutral 4 | neutral 1 | nothing |
  | `--color-under-1` | neutral 3 | neutral 1 | nothing; the page's `--fill-down` |
  | `--color-mid` | neutral 2 | neutral 1 | the page level (paper's value) |
  | `--color-over-1` | neutral 1 | neutral 2 | surface and region levels (bench's value) |
  | `--color-over-2` | neutral 1 | neutral 3 | the dialog level |

  massimo-v4's mapping is light [4, 3, 2, 1, white] and dark [1, 2, 3, 4, 5] with mid the page; this kit's source has no step lighter than 1 in light nor darker than 1 in dark, and mid and over-1 must equal today's paper (light 2, dark 1) and bench (light 1, dark 2). No strictly ordered five-rung ladder of source steps holds both (paper is the darkest step in dark and bench the lightest in light, one rung apart), so the ladder ties: over-2 equals over-1 in light, under-1 and under-2 equal mid in dark. `check` holds the order weakly (over never darker than under, in either scheme), not strictly. White (massimo's light over-2) is not a step of the source, so it is not used.
  `--fill`, `--fill-up`, `--fill-down` on the root are `var(--color-mid)`, `var(--color-over-1)`, `var(--color-under-1)`. `--color-paper` and `--color-bench` are now exactly `var(--color-mid)` and `var(--color-over-1)`, `aliasOf` set, no pairs, with a note that they go at the 0.34.0 bump (D71); no kit stylesheet reads them (a check line).
- **Families**: every role, the ring and the fills name one. Ground: the rungs, paper, bench, track, the fills. Text: ink, muted, quiet, faint. Line: line, edge. Accent: accent, on-accent. Status: critical, warning, success, information. State: tint, hover, press, edge-hover, accent-hover, the focus ring.
- **Hover and track** (both neutral 4): both stay, said in the colour manifest's rules and in each one's `what`: hover is the scale's hover step for a component's ground, the track the rail a mark runs on, and a theme may move one without the other; removing either is a public rename the alias allowance does not cover.
- **Pairs**: every pair that stood on paper or bench now stands on all five rungs (43 pairs to 91); each foreground's `on` and `pairs`, and each rung's `pairs`, follow.
- **The ties** (`tokens/levels/levels.manifest.ts` `containers`):

  | Level | Rung | Edge |
  |---|---|---|
  | part, control, field, group | none (its host's) | none |
  | surface | over-1 | `--color-line` |
  | dialog | over-2 | `--color-edge` |
  | region | over-1 | `--color-line` |
  | page | mid | none |

- **The surfaces** (22, `SURFACES` in `scripts/check.mjs`): each paints its level's rung through its own `--_…-bg`, draws its border in its level's edge role, and declares `--fill`, `--fill-up`, `--fill-down` on its own rule. Surface: `ui-card`, `div.alert`, `div.empty`, `div.item`. Dialog: `ui-card[level="dialog"]` (new property `--card-dialog-bg`), `dialog.dialog`, `dialog.drawer`, `ui-popover`, `ui-menu`, the lists of `ui-select` and `ui-combobox`, `ui-date-picker`'s calendar, `ui-tooltip`, `ui-hover-card`, the toast, `div.preview`, `block-nav-menu`'s panel, `block-trigger`'s panel, the card on `block-index`'s stage. Region: `shell-app-sidebar`, `block-index`'s stage. Page: `shell-app`.
- **Every other kit read of paper or bench** (controls' faces, kbd, badges, the story's code, the grid, the trigger's handle, the upload) now reads `--color-mid` or `--color-over-1`, the same value: no look changes. Their manifests' defaults and `colors` follow. `site/`, `demo/index.html`, `jig/jig.src.html` and `jig/CLAUDE.md` read the rung names too; `site/stories/colour-by-role.mjs` names mid. `tokens/reset.css` still reads `--color-paper` (outside the scope; the alias keeps it right).
- **Word rules**: `docs/vocabulary.json` (37 to 46 terms): "layer" in every sense with its compound (token, kit, cascade, plus new top layer, shadow layer, stack layer), "level" only for container levels (its schema moved to `ContainerTie.level`, dialog added), "tier" only for space tiers ("three tiers of the token stack" is now "three layers"), the colour role's list with hover, press, edge-hover and accent-hover and the five rungs, the "literals" sentence fixed (on-accent and the status roles point at steps), and new terms role family, surface rung, fill, relief, elevation, material. The root `CLAUDE.md` has a "One meaning per word" rule (two registry lines merged to stay at 60). `kit/CLAUDE.md`'s Properties line names the fills (at 70 words). `docs/model.md`: the levels table without numbers (Surface and Dialog were both "3"), with Ground and Edge columns, and a Surface ladder section.

## Check lines and their fixtures

Each new line was red on the tree before its fix, or its fixtures reproduce the tree before L-065 (shown red in a run before the fix of the fixture itself: the badge fixture and the item fixture missed once, `static-1`).

- `tokens: the taxonomy (D80, D81)…` (`taxonomyProblems`, `scripts/token-schema.mjs`), 17 fixtures among the token rules: a role with no family, a family off the list, a family on a scale step, the ring with none, a rung no role names, a rung on another name, over-2 darker than over-1 in dark, under-1 lighter than mid in light, a rung that is not two steps, an alias that is not `var()` of its role, an alias of an alias, an alias with pairs, a contrast pair on an alias, a fill that is not the page's neighbour, a level missing from `containers`, an edge that is not a line role, a rung off the ladder.
- `kit stylesheets: none reads --color-paper or --color-bench…`: two fixtures (a plain read, a read through a CSS escape). Red before the renames (34 kit stylesheets read them).
- `kit: each of the 22 surfaces … paints its level's rung, draws its level's edge and sets its fills on itself` and `kit: the surface tie rule bites (7 fixtures)`: a card on mid, a popover on mid (the tree before L-065), a dialog ruled by line, a menu without `--fill-up`, a card with the page's `--fill-down`, the sidebar painting a literal, a surface whose rule is gone.
- `kit: each of the 8 block, shell and private manifests names a container level` (a fixture level "raised" is refused).
- The token block: a fill declared off a surface's own rule fails (`blockProblems`), one fixture among the token-block rules (`ui-box:hover { --fill: … }`); the exemption reads `SURFACES`.
- `the word rules hold in N texts…` and `the word rules each bite (10 fixtures)` (`wordRuleProblems`): "tiers of the token stack", "token tier", "elevation level", "levels of elevation", "surface-layer", "layer-01", a relief named ground, an elevation named overlay, a value shared by two axes, and the accepted compounds passing. Red on the tree before: `docs/vocabulary.json`'s "three tiers of the token stack" is in no text the line reads (it reads entry files and token manifests' `what`), so that sentence was fixed by hand. What the line cannot read, it says: a bare "layer", "level" or "tier" in prose, the work stack's bare "layer" outside `docs/loops/stack/`, and the component kinds that share five words with the levels.
- Changed fixtures: `site-check.mjs` "a reader dropped from a Read by cell" now expects any readers row (row 1 is now a rung with one reader, so the regex removes from row 2); the role-pairing badge fixture and the "information pairs dropped" fixture name over-1; a token fixture's "pair that does not name its token" names mid.
- Browser: `kit/test/tokens.test.js` holds the five rungs and paper and bench in light and dark from the source, and a new test mounts a card and a card at level dialog in a scope, in both schemes, and reads `--fill`, `--fill-up`, `--fill-down` inside each (dark: a card's `--fill-up` is not the page's, so a card that did not declare its own fails). The popover, tooltip, hover card, dialog, drawer, preview and index tests expect over-2 (the index card) where they expected paper or bench.

## Every ground and edge that changed

Read from before and after screenshots (Chromium, `shots/`), with a pixel diff of each pair: at rest the demo, the card sheet, the popover sheet and Home differ in no pixel in either scheme but a running progress bar and spinner. The changes show only in what opens:

- **Popups** (popover, menu, select, combo box and date picker lists, tooltip, hover card, toast, preview, trigger panel): paper to over-2: light neutral 2 to 1, dark neutral 1 to 3. In dark the open menu and popover now stand lighter than the cards they open from (`demo-menu-open…`, `demo-popover-open…`); in light they are the cards' white-most step, ruled by their edge.
- **The nav menu's panel**: bench to over-2, not paper as first written here (corrected in L-067, from the review of L-058 to L-066): light unchanged (neutral 1), dark neutral 2 to 3.
- **Dialog, drawer, card at level dialog**: bench to over-2: light unchanged (neutral 1), dark neutral 2 to 3 (`demo-dialog-open-…-dark-after.png`: the dialog reads a step lighter than the cards behind it).
- **The index's stage card**: paper to over-2, on a stage that stays over-1 (bench): light neutral 2 to 1 (the card now matches the stage and is told from it by its edge alone), dark neutral 1 to 3 (the card stands a step over the stage: the inversion is gone). `site-components-index-1600-…`. The site's modal index keeps its own override (stage mid, card over-1), renamed.
- **Edges**: none changed; the tie found the split already as the level rule says (surface and region by line, dialog by edge).
- **What sits on a dialog-level surface**: every control's face keeps its value, but on a popup or a dialog the ground under it moved. In dark a neutral button (over-1, step 2) and a text box (mid, step 1) are now darker than a dialog or popup (step 3), where before a button matched the dialog and stood lighter than a popover; a card inside a dialog or popover is a step darker than its host. In light a text box in a popover reads a step darker than the popover (`demo-popover-open-…-light-after.png`: the popover is now the cards' neutral 1, its field neutral 2). No part reads the fills yet; L-062's reliefs are where a control takes its host's step.
- **Headless fallbacks**: popups, the dialog, drawer, preview, panels and the index card fall back to `white` where the popups and the index card fell back to `whitesmoke`.
- Cards, alerts, empties, items, the sidebar, the stage, the page, every control's own value: unchanged.
- **The colour story and the colour token sheet** (`story-colour-…`, `tokens-color-…`): five rung rows and the fills appear, 91 pair rows where there were 43; paper and bench had no swatch and printed `var(--color-mid)` as their step, fixed in `site/pages.mjs` (`stepOf` follows a role to the role it names; `swatchStyle` draws an old name as the role it names, by its own token).

## New sentences (D53)

The colour manifest's guidance `what` and `use` for the five rungs, the fills, paper and bench; the added sentences on hover and track; three rules (the ladder, the fills and aliases, families with hover and track); the semantic layer's `what`. The levels manifest's eight `containers` notes and one rule. `tokens/manifest.ts`'s comments on each axis. The vocabulary's ten new or rewritten definitions and scope notes. `docs/model.md`'s levels and ladder text. The root and kit `CLAUDE.md` lines. All the builder's, not confirmed.

## Picks, not confirmed

- The ladder's ties (over-2 = over-1 in light; under-1 = under-2 = mid in dark), forced by keeping paper and bench value-equal with source steps only. The alternative, a strict ladder, moves the dark page or the light surfaces: the user's to choose.
- Every popup, the preview and the nav and trigger panels at the dialog level (over-2), so they changed ground; the index's stage at the region level and its card one rung up.
- Dark over-2 at neutral 3. Neutral 2 (one more tie, over-2 = over-1 in dark too) would leave dialogs and popups where they were in dark and keep controls from reading darker than their dialog, at the cost of no step between a card and a popup in either scheme.
- Under-1 and under-2 light steps 3 and 4 (component grounds); nothing paints them yet.
- The relief names (lifted, flush, recessed, floating), the elevation names (h0 to h4), the fill as a token kind, the family of each role (edge-hover and accent-hover as state, track as ground, on-accent as accent, the ring as state).
- Headless fallbacks: under-1 and under-2 gainsboro, over-2 white, mid whitesmoke, over-1 white.
- `kit/test/` taken as inside the brief's `kit` scope: the tests of the surfaces changed with them.

## Now false in `docs/STATE.md`

- "Guidance … covers 171 tokens in 45 entries … all 40 of colour": colour has eight tokens and six entries more (five rungs, three fills), not recounted here.
- "the roles of D26 point at their steps … Four text roles…": the roles now include five rungs; paper and bench are aliases of mid and over-1.
- "Role pairing … (35 blocks in 28 items)" and "pairs" counts: the contrast list has 91 pairs.
- `LayerManifest.level` and the "Level 3 is both Surface and Dialog" remarks in the taxonomy's inventory are settled.
- "The vocabulary … 36 terms": 46 (37 before this layer).

## Not done

- The work stack's bare "layer" stays in `.claude/CLAUDE.md`, the agents, the skill, `docs/loops/README.md`, `scripts/CLAUDE.md`, `prototypes/CLAUDE.md` and `scripts/stack.mjs`: all outside the scope but `scripts/CLAUDE.md`, which is at its 60-line budget and describes the stack as `stack.mjs` names it. The vocabulary records "stack layer" and says so.
- `tokens/reset.css` reads `--color-paper` (outside the scope; correct through the alias). `tokens/CLAUDE.md` says nothing of the ladder (outside the scope).
- No part reads the fills yet (L-062's reliefs will). The component kinds that share words with the levels are unchanged (a breaking rename).
- Screenshots in Chromium only; no Firefox or WebKit look.

## Proof

- `npm run build`: every generated file built.
- `npm run check:static` (last run, after every edit): exit 0, 406 passes (399 before), 0 FAIL, 0 skip; three `stale` lines (the site, the demo and the jig behind their published copies).
- `node scripts/check.mjs --only card,popover,menu,select,combobox,date-picker,tooltip,hover-card,pattern-dialog,pattern-drawer,pattern-toast,pattern-preview,pattern-alert,pattern-empty,pattern-item,block-nav-menu,block-trigger,block-index,shell-app,tokens,site,pages`: exit 0, 2,062 passes, 551 in each of Chromium, Firefox and WebKit (Chromium's extra garbage-collection line belongs to `ui-field`, not in this run), 0 FAIL, 0 skip, the same three `stale` lines. PARTIAL RUN, NOT THE GATE.
- `node scripts/check.mjs --only button,join,checkbox,radio,input,number,textarea,otp,listbox,upload,pattern-badge,pattern-kbd,pattern-story,pattern-grid,tokens,site` (the renamed reads and the six test files the rename touched): 237 browser passes in each engine, 0 skip; exit 1 on one static line, the colour story's roles table, whose second derivation in `scripts/site-check.mjs` (`stepIn`) did not follow paper and bench to their rungs after the `pages.mjs` fix; fixed, and the last `check:static` holds it. The site's browser lines were not run again after that fix (the change is to two table cells' text).
- The new fills test was not run against a card without its fills; without them a part in a card reads the root's mid, over-1 and under-1, which differ from over-1, over-2 and mid in both schemes, so each of its first card assertions would fail.
