# L-067 result: cleanup after the materials work

Status: record.

Built in the main checkout, uncommitted. Probe scripts, logs and screenshots are in `shots/` beside this file (ignored by git), never outside the repo.

## 1. Stale sentences

Each sentence below was false; it now says what is true.

- `tokens/elevation/elevation.manifest.ts`, the casts' `use`: "today's theme casts none, so no component reads one yet" is now "no component reads a cast directly; the materials that cast (Physical and the two glasses) put one in a relief role, which a surface reads (L-062)".
- `tokens/manifest.ts`:
  - the axes comment: "relief and material are declared only, and the materials layer (L-062) fills them" is now "All six are used", with who uses each;
  - `RELIEFS`: "declared only; L-062 ties each to a fill step" is now "each a set of relief roles of the materials group … that a surface reads";
  - `MATERIALS`: "declared only, L-062 fills them" is now "each a scope of the materials group on `data-material` that sets every relief role (L-062)";
  - `aliasOf`: "until the 0.34.0 bump (D71)" is now "until the next breaking bump (D71; none is kept since 0.34.0, L-066)";
  - the guidance comments (lines 113 and 232) name the materials group with geometry and motion (item 3).
- `scripts/token-schema.mjs`: two messages say an alias is "kept until a bump", not "the bump"; the fixture in `scripts/check.mjs` that matches one follows.
- `docs/vocabulary.json`:
  - shadow layer: "none in today's theme (D75)" is now "Affine, which is Flat, draws none (D75, D77)";
  - stack layer's scope note: it no longer lists the entry files as writing a bare "layer"; it says `check` holds them (item 2) and that the agents are not read.
- **Paper and bench as role names** (the rungs `mid` and `over-1` since L-066), each now the rung it is:
  - in the kit:
    - `handle.css` and `handle.manifest.ts` (over-1);
    - `trigger.css`: "the bench ground" is now "the ground (the handle's over-1, the panel's over-2)";
    - `toast.css`: paper is now over-2, which it reads;
    - `grid.css` and `grid.manifest.ts` (mid, and "the ground beside it");
    - `preview.css` and `preview.manifest.ts`: bench is now over-2, which it reads;
    - `story.css` and `story.manifest.ts`: over-1, and "no box, ground or corner"; "pages that want the bench" is now "the box";
    - `badge.css` and `badge.manifest.ts`: over-1, and "pairs each status role with the ladder's rungs only";
    - `status.manifest.ts` and `index.manifest.ts` (pattern): "the accent on paper" is now "on the mid rung";
    - the popover, tooltip and hover card manifests: "the paper ground" is now "the over-2 ground (the dialog level's)", which they have read since L-065;
    - `menu.css`: "paper and ink" is now "the over-2 rung and ink";
    - `button.manifest.ts`: "the bench ground" is now "the over-1 ground";
    - `app.css`: the mid ground;
    - `block-index`'s manifest, `--block-index-stage-bg`'s note: "the page's paper" is now "the page's mid rung". "In a box on the bench (a dialog), set the paper" is now "In a box on another rung (a dialog is over-2), set the rung that is not the box's".
  - `tokens/levels/levels.manifest.ts`: "(today's bench)" and "(today's paper)" are dropped.
  - Test names and messages in `kit/test/`: `pattern-alert`, `-badge`, `-empty`, `-grid`, `-item`, `-kbd`, `-story` and `tokens.test.js` (bench is now over-1, paper mid). No check reads a test's name; I grepped `scripts/` and `kit/test/cases.js` first.
  - `site/site.css`: six comments. The modal index's ground was called "the bench, the dialog's"; it is the dialog's over-2.
  - Messages and comments in `scripts/check.mjs` (the demo's page base, the scheme line, the jig's ground) and `scripts/site-check.mjs` (the Theme select, the window ground, the system scheme) now say "the mid rung". Variable names are kept.
  - Kept as words: `--color-paper` and `--color-bench` in the retired-name line and its fixtures, the vocabulary's hidden labels, `color.css`'s "once paper and bench", and the colour manifest's "Paper was its old name".
- **"No shadow" said of a floating or lifted surface**, false under a material that casts (L-062), now says "under Flat":
  - the popover, tooltip, hover card, listbox, combo box, date picker and select manifests;
  - `preview.manifest.ts` (summary and rule; "no elevation" is dropped) and `preview.css`;
  - `toast.css`;
  - the trigger's and the nav menu's panel ground notes, and their stylesheet headers;
  - `index.css` and `command.css`.

  Tests that assert no shadow still pass, since they mount with no material.

- **From the review of L-058 to L-066, in the coordinator's wording** (this replaces my own earlier wording of the same sentences in `tokens/manifest.ts` and the elevation manifest):
  - `scripts/check.mjs` (the hover-media line's comment) and `kit/test/hover-press.test.js`'s header: "No engine here can be driven by touch or made to report hover: none" is now "The check's contexts have no touch. A context made with hasTouch (Chromium also isMobile) reports hover: none and takes taps, so this could be a real test; until it is, this static line stands for it".
  - `tokens/color/color.manifest.ts`, the fills' `use`: "No stylesheet of the kit reads them yet: the reliefs of L-062 will" is now "No stylesheet of the kit reads them: L-062's reliefs read the relief roles, and a control keeps its own rung wherever it sits".
  - `tokens/elevation/elevation.manifest.ts`:
    - the implementation layer: "No component names a cast: a surface's shadow property defaults to its relief's shadow, which Physical and the glass materials build from h2, h4 and inset 2 (L-062)";
    - the casts: "Flat casts none; under Physical and the glass materials a lifted surface takes h2 and a floating one h4, through the relief roles";
    - the insets: "Inset 2 is read by the materials for a well; nothing reads inset 1".
  - `tokens/manifest.ts`:
    - the axes comment: "relief and material are used by the materials group (L-062)";
    - `RELIEFS`: "(the materials group's relief roles, L-062; the step is said of a surface on the page and no check holds it …)";
    - `MATERIALS`: "(D77; each a scope of tokens/materials, L-062)";
    - `aliasOf`: "until a bump; none is kept since 0.34.0 (paper and bench went, L-066)".
  - `docs/loops/stack/L-065-…/result.md` (a record, fixed at the coordinator's word): the nav menu's panel is taken out of the popups that went from paper. A line says it went from bench to over-2: light unchanged, dark neutral 2 to 3.
- **D84 (the user, 2026-11-27):** a part keeps its own rung wherever it sits, and no kit part reads the fills. The text now says so, with D84:
  - `tokens/color/color.manifest.ts`: the fills' `use` ("no kit part reads them (D84) … the fills stay for a page's own use"), the fills rule, and the avoid's `why`;
  - `tokens/manifest.ts`: the `fill` kind's comment, and `RELIEFS`;
  - `docs/model.md`: the ladder paragraph;
  - `docs/vocabulary.json`: fill's definition ("sets on itself", not "for what sits in it") and relief's ("it keeps its own rung wherever it sits (D83, D84)");
  - `kit/CLAUDE.md`'s Properties line: "a surface sets `--fill`, `--fill-up`, `--fill-down`, which no part reads (D84)". It is kept at 70 words by "Pages set public names, never the kit", "over a token or literal" and "and channels".
  - `kit/manifest.ts` says nothing of the fills, so it is unchanged.

## 2. Word rules (D80)

- **The work stack's bare "layer"** is now "stack layer" in `.claude/CLAUDE.md`, `.claude/skills/build-loop/SKILL.md`, `briefs.md`, `docs/loops/README.md`, `prototypes/CLAUDE.md` and `scripts/CLAUDE.md`, and in `scripts/stack.mjs`'s header, its comments and its messages (`no stack layer L-0xx`, `a stack layer needs a title`, `Stack layers since the last green`, and the others). The stack itself is "the work stack", as the vocabulary names it. The code's `q.layers` and the queue's `layers` key are unchanged.
- **The kit's bare "layer"** in the same files takes its compound too, since the rule cannot tell the senses apart:
  - root `CLAUDE.md`: "The kit layers above components";
  - `scripts/CLAUDE.md`: "Kit layers, lowest first", "(one kit layer)", "in a kit layer", "its own kit layer or lower", "the three kit layer guides", "the kit layers' entries", "in any kit layer", "a block or shell tag", and `` `layers` `` as a field name and a section name.
- The root `CLAUDE.md`'s word rule lists the compounds as "(token, kit, cascade, top, shadow, stack)"; it no longer says the work stack's is allowed bare under `docs/loops/stack/`.
- **New check** (`bareLayerProblems` and `scriptWords` in `scripts/token-schema.mjs`, two lines in `scripts/check.mjs`'s vocabulary section):
  - "the work stack's word: every "layer" in 7 entry files and scripts/stack.mjs's comments and messages takes its compound".
  - A compound is `LAYER_COMPOUNDS` before it, `@` before it, or "of the (token) stack" after it. Code spans and a quoted "layer" are skipped.
  - `scriptWords` is a small scanner that keeps comments and literal text at their own positions, so a problem's line is the source's. It blanks code and interpolations, nested templates included. It does not know regex literals.
  - **Red first:** before the rewording, the rule found 31 bare uses in these files and 7 in `stack.mjs` (and 14 more, all code, before the scanner replaced a regex). After it, none.
  - The fixture line has 9 fixtures: a bare layer, "the layer stack", a possessive, a capital at a line's start, every compound, code and quotes, a message, a comment, and a field with a nested template in code.
- **Not read:** the agents in `.claude/agents/`, which are outside this stack layer's scope. They still hold 2 bare uses.

## 3. Materials guidance printed

- **`kit/catalog.json`** has a `materials` key (`guideCatalog`). **`kit/catalog.md`** has a "## Materials" section after Motion, one line an entry. **The materials token sheet** has its Guidance table (`site/pages.mjs`), as geometry and motion have.
- **The group is picked by its id:** its system is colour, and the colour group prints otherwise.
- **The second derivations follow:**
  - `scripts/check.mjs`'s guide line covers geometry, motion and materials. It has two more fixtures: the materials section gone from the json, and a materials entry's line dropped from the md.
  - `scripts/site-check.mjs`'s `guideRows` follows too.
- **The completeness rule** (`tokenSchemaProblems`) holds the materials group to what, use and scales for every entry. It has a new fixture ("a materials entry with no scales").
  - **Red first:** before `scales` was added it reported 9 problems, one an entry.
- **`scales` for the nine entries (picks):**
  - the four relief entries are "F": the shadows and filters in them are multiples of the scope's M, though their grounds and edges are colours;
  - the four paint entries and the glass factors are "none".
- **Elevation** already printed: it is geometry, and its catalog section was there.

## 4. Theme faces

- **Pick: "a faces file the build inlines"**, into the theme's own built file. `themeCss` no longer writes `@import url("fonts.css")`. `themeFaces` (`scripts/lib.mjs`) copies the face stylesheet in:
  - its `@import`s first, which must be absolute; a relative one throws, naming the theme and the file;
  - its `@font-face` rules as written;
  - every other rule under `:root[data-affine-theme="<id>"]`: `:root` becomes the selector, any other selector a descendant of it.
  - A nested rule is refused, and so is text outside a flat rule.
- So a page that links `tokens.theme-<id>.css` and the site, which inlines every theme's file, get the same faces, and they apply under that theme only.
- `themeFile` reads the stylesheet. `themeSheets`' refusal of a theme with faces is gone.
- **`themeBuiltProblems`** takes the face sheet's text. It derives the scoped rules and the imports apart from `themeFaces`. It fails a face rule left out or unscoped, a missing or late `@import`, a relative one, and an `@import` in a theme with no faces.
- **The test-only fixture theme** is `fixture-faces`, with `tokens/fonts.css` as its faces. It is an object in `check.mjs`, with no file and no registry entry.
- **Static fixtures** (in the theme fixture line, now "14 more"):
  - no relative `@import`;
  - the absolute `@import` first;
  - the rules under the theme's root;
  - its own built file passes;
  - a file without the `@import` fails;
  - a face rule left unscoped fails;
  - a face sheet with a relative `@import` is refused;
  - a face sheet with a nested rule is refused. This one failed first, on a parser order fault, which I fixed.
- **Browser line** (per engine, `--only tokens`): "a theme's faces load from its built file inlined, with no relative @import, and apply under that theme only". It inlines `fixture-faces`' built file on the suite page and reads a `.t-display` heading:
  - under the theme: Inter Tight at 800;
  - under Affine and with no theme: the body face at 600.
  - **Red first** (`shots/faces-probe.mjs`, Chromium, Firefox and WebKit): the L-063 form (`@import url("fonts.css")`) fails in all three; the new file passes in all three.
  - **Found:** Firefox and WebKit apply a `<style>` only once its `@import` has loaded, so the line waits for the sheet's load event. A page whose face URL hangs draws nothing of the theme in those engines until it answers. `tokens/fonts.css` has the same trait today.
- **Found, not changed:** a real theme whose face stylesheet sets `--font-mono`, as `tokens/fonts.css` does, will now declare it in its built token file. The check's `--font-mono` line refuses any token CSS but `fonts.css` that declares it, so the first such theme will fail that line. The fixture theme is in memory only and never meets it.
- **Guides:** `tokens/themes/theme.ts` (`ThemeFaces`, which the Themes tab prints) and `tokens/CLAUDE.md` (the theme line).

## 5. A broken theme file

- **The loader:** `loadThemes(registry, files)` (`scripts/lib.mjs`) imports the registry inside a catch. When it fails, it imports each `*.theme.ts` and `theme.ts` alone to name the broken one, and the themes are none. `THEMES` and `THEME_ERRORS` come from it.
- **The build** builds every other file, prints `<file> does not load, so no theme is built: <message>` and exits 1.
- **`check`:**
  - "tokens/themes: every theme file loads (N themes)" is a FAIL naming each file. The theme lines after it do not run (`if (!THEME_ERRORS.length)`).
  - "a theme file that does not load is named, not thrown" has 4 fixtures, each a set of `data:` modules: a file that does not parse, one that throws, a broken registry, and a sound one.
- **`serve`:** the site's request still answers.
- **Proved by hand:** I appended `export const broken = ;` to `tokens/themes/sage-teal.theme.ts`.
  - `node scripts/build.mjs` printed "tokens/themes/sage-teal.theme.ts does not load, so no theme is built: Expression expected" and built the rest.
  - A request to the served site returned 200.
  - `npm run check:static` ran to its end with exit 1 and 416 passes (`shots/static-broken.log`). Its FAILs:
    - "every theme file loads (0 themes)", naming sage-teal.theme.ts;
    - the import-graph line, naming the same file and line;
    - four site lines that expect themes.
  - It threw nowhere. The fixture line also failed in that run, on a quoting fault in its own `data:` URLs, since fixed.
  - I restored the file byte for byte from a copy.

## 6. Physical and Liquid Glass

- **Before and after shots, Chromium** at 10, 14 and 22px, light and dark:
  - the demo's form, at rest, under no material, Flat, Physical and Liquid Glass;
  - the demo's dialog open, under each of those;
  - the Materials tab.
- **Firefox and WebKit:** Liquid Glass with the dialog open, at 14px, both schemes.
- The shots are `shots/{before,after}-*.png`, made by `shots/shots.mjs`, which serves the tree in-process on a free port.

Values changed, each with its reason in its manifest note and its stylesheet comment:

| Constant | Was (light, dark) | Now (light, dark) | Why |
|---|---|---|---|
| `--paint-bevel-top` | white .5, .125 | white .9, .25 | The lit top edge did not read at 14px, and in dark it was invisible. |
| `--paint-bevel-bottom` | shade .05, black .15 | shade .16, black .6 | The bevel's lower edge did not read at 14px. |
| `--paint-bevel-ring` | shade .06, black .18 | shade .16, black .6 | A lifted part did not stand off its host at 14px. |
| `--paint-glass-face-clear` | over-2 at 18% (one value) | `light-dark(` over-2 at 18%, at 50% `)` | In dark, 18% let a textarea's edge, a card's border and text read through the dialog. Light is unchanged. 50% keeps liquid glass clearer than frosted's 56%. |
| `--materials-clear-blur` | 0.2 M | 0.6 M (3px at 14px) | At 22px in dark, text behind the dialog read through it at any face under frosted's. A blur still well under frosted's 1.6 M makes it a texture. This one reaches light too. |

**Tried and dropped:**
- `--elevation-dark-budget` .44 to .7 made no difference I could see in any shot: black on the dark mid rung (neutral 1) stays near the ground whatever the alpha. It reached every cast in dark, so it is back at .44.
- A clear face of 64% and then 72% in dark: 72% was more opaque than frosted's face. 50% with a 0.6 M blur reads as well, in the shots.

**What the after shots show:**
- Physical in light: a dark lower edge and ring on every button, card and box, and the h2 cast as before.
- Physical in dark: a lit top edge on cards and buttons. Its cast in dark is still faint, and **constants alone cannot make a dark cast read** on neutral 1. That is the user's: a lighter dark ground under Physical, or a lit halo, would be a rung or a new paint, not a constant.
- Liquid Glass's dialog in dark (Chromium at 10, 14 and 22px; Firefox and WebKit at 14px) is a pane through which the page shows as a soft blur. Its own text reads plainly.
  - At 22px the JSON behind it is a smear, not letters.
  - In light (14px) it is a pale pane over the form.
  - On the Materials tab the stripes show through muted.
- 10px reads as 14px, smaller.

**Who else the changes reach:**
- The three bevel constants are read by Physical alone.
- The clear face is read by Liquid Glass's lifted and floating reliefs, in dark only.
- The clear blur is read by every Liquid Glass lifted and floating surface, in both schemes.

**Flat did not change:**
- I compared the 24 before and after pairs under no material and under Flat with `cmp`. 23 are byte-identical.
- The 24th (none, dialog, 22px, dark) differs because its before shot was itself an unsteady frame: it differs from its own before-Flat twin. Its after shot is byte-identical to that before-Flat shot.

## Picks, not confirmed

- **The five values above**, which are inputs (D27). A Liquid Glass face that differs by scheme. A blur that also changes Liquid Glass in light.
- **Faces copied into the theme's file:** a face rule goes under the theme's root, `:root` maps to it, and a nested face rule or a relative `@import` is refused.
- **A broken theme file leaves no theme**, not the themes that did load. `check` skips the theme lines after the FAIL.
- **"stack layer" and "the work stack"** as the words. The rule's compound list. The kit's bare "layer" reworded in the same files.
- **The materials entries' `scales`.** The catalog's section intro sentence for Materials.
- **"under Flat"** as the qualifier for no shadow, and the rung names in place of paper and bench.

## Now false in `docs/STATE.md`

- **Materials guidance printed nowhere:** it prints in the catalog and on the sheet.
- **A theme's faces `@import`, refused by the site:** they are copied into the theme's file and the site carries them.
- **A broken theme file throws:** it is a FAIL naming it, and build, check and serve go on.
- **The work stack's bare "layer" in the entry files:** reworded, and held by `check` (not in `.claude/agents/`).
- **`tokens/manifest.ts` saying relief and material are "declared only" and `aliasOf` lasts "until the 0.34.0 bump":** corrected.
- **"Physical reads faint at 14px; Liquid Glass busy behind a dialog in dark":** changed by the values above. Physical's cast in dark is still faint (above).
- **Liquid Glass's blur:** it is 0.6 M, not 0.2 M (`docs/loops/stack/L-062-…/result.md` keeps its own figures, as a record).
- **The vocabulary's stack-layer and shadow-layer notes:** reworded.
- **The `check:static` pass count:** see Proof.

## Not done

- The agents' bare "layer" (`.claude/agents/`, outside the scope).
- `docs/model.md` still says nothing of shadows. The brief named it in the scope but not as an item.
- No full `npm run check`, as "How to finish" says.

## Found

- **Other sessions' checks ran in this checkout while I worked.**
  - Someone else's `npm run check:static` (not started by me; another session's shell) ran here while `tokens/themes/sage-teal.theme.ts` was broken on purpose for item 5's proof. Its result is not valid for this tree.
  - The reviewer's checks ran in its own clones at the same time, which made every static run slow (about 20 minutes, mostly the validator of the built pages).
- **The broken-theme static run (`shots/static-broken.log`)** ran while I was still editing other files. Its four site FAILs follow from "no themes" by reading, not by a run on a frozen tree.
- **L-058 to L-060's leftovers** (the "sky contrast" comment, the deepskyblue in `docs/model.md`, the colour story's `skyblue`) are already gone from the tree. `--color-on-accent`'s headless fallback is still `black` on a white role (L-060): it is a value, not a sentence, and I left it.

## Proof

- **The build's exit on a broken theme file, in one command:** break `sage-teal.theme.ts`, `node scripts/build.mjs`, `echo $?`, restore. It printed "tokens/themes/sage-teal.theme.ts does not load, so no theme is built: Expression expected" and "build exit 1" (`shots/build-broken.log`).
  - It prints no `built` line, since it exits before that line.
  - The three theme files on disk were the earlier build's. The other generated files are written by the same `build()` call, before the exit.
  - The file was restored, and `git diff` on it is empty.
- **Red first for item 3** (`shots/static-mutation-item3.log`): with `materials` dropped from `guideCatalog` and from the sheet's guidance condition, then rebuilt, the run failed on:
  - "kit/catalog.json … the geometry, motion and materials guidance …": "kit/catalog.json has no materials section";
  - "site: each page's tables equal their manifests": "/tokens/materials: no guidance table (9 rows expected)".

  I stopped that run there, restored both files from copies, and rebuilt.
- **The final `npm run build`:** exit 0.
- **The final `npm run check:static`**, on a tree with no edit during it (`shots/static-final.log`): exit 0, 427 passes, 0 FAIL, 0 skip. It printed four `stale` lines:
  - "Affine UI (the site): site/dist/site.html is not what was published (316f171df9063e69); … set published: "46e9c674ca1a9863""
  - "Affine UI Components: demo/dist/demo.html is not what was published (b5d8bdb0ec1e23a8); … "6fca0f50347a400e""
  - "Affine Geometry Jig: jig/dist/jig.html is not what was published (ecadcf89477580fa); … "8cbccd2b12705f9d""
  - "Affine UI Runs: 3 rows behind the records"
- **The targeted run**, on the same tree (`shots/only-final.log`): `node scripts/check.mjs --only tokens,materials,site,pages,hover-press,pattern-alert,pattern-badge,pattern-empty,pattern-grid,pattern-item,pattern-kbd,pattern-story,pattern-preview,pattern-toast,pattern-status,pattern-index,tooltip,hover-card,popover,listbox,combobox,date-picker,select,button,menu,block-index,block-trigger,block-nav-menu,block-command,shell-app`.
  - Exit 0, 2,590 passes, 0 FAIL, 0 skip, and the same four `stale` lines.
  - 720 passes in each of Chromium, Firefox and WebKit, and 430 static.
  - WebKit ran: the screen was unlocked.
  - Chromium equals the others because `--only` leaves out the `ui-field` garbage-collection line.
  - The new faces line passed in all three engines. So did the materials and themes lines, the kit suite with the renamed tests, and every site line.
  - PARTIAL RUN, NOT THE GATE.
- **The earlier logs** in `shots/` are diagnostic and stale: `static-1.log` was stopped mid-run; `static-broken.log` and `static-mutation-item3.log` are the two proofs above.
