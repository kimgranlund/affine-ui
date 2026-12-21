# L-063 result: themes, a registry of theme files (inputs only), built per theme; Affine and two colour-only family swaps

Status: record.

## What changed

- **`tokens/themes/`** (new folder; no `themes.manifest.ts`, so it is not a token group and `tokens/registry.ts` is untouched):
  - `theme.ts`: the type. A theme is `{ id, name, sentence, status, colour, material, materialReason?, elevation?, faces?, constants? }`. `colour` maps a role scale (`COLOUR_SCALES`: neutral, accent, critical, warning, success, information) to `{ light, dark, reason }` families of `tokens/color/source/radix/`; `elevation` and `constants` map a constant's name to `{ value, reason }`; `faces` is `{ stylesheet, reason }`, a stylesheet under `tokens/`. `defineTheme`.
  - `registry.ts`: every theme, Affine first.
  - `affine.theme.ts`: today's inputs, no override, Flat.
  - `mauve-violet.theme.ts`: neutral mauve, accent violet, both schemes, Flat.
  - `sage-teal.theme.ts`: neutral sage, accent teal, both schemes, Flat.
- **The build** (`scripts/lib.mjs`): `THEMES` (the registry, read once with a top-level `await` so the synchronous `outputs()` lists each file), `themeSelector`, `THEME_STEPS`, `themeAttributes(theme)` (`data-affine-theme`, and `data-material` when not Flat), `themeCss(theme, { groups, src })`, `themeFile`, `themeFromChangeSet`, `themeSource`. `outputs()` gains `tokens/tokens.theme-<id>.css` per theme, after the palettes file.
  - A built file holds only what the theme overrides, under `:root[data-affine-theme="<id>"]`. A swapped scale is its 24 steps (1 to 12, a1 to a12), each `light-dark(<light family's css>, <dark family's css>)` from the source JSON, passed through; `-contrast` stays the colour group's. A constant is its value as written, with its reason in a comment.
  - Elevation overrides are declared there too (materials.css reads `--elevation-unit-share` at run time). The casts are generated again by `elevationCasts` over the merged constants, on the theme root, its `.scope`s and its `ui-tier`s, because the build bakes the coefficients into `tokens.geometry.css`.
  - Faces put an `@import` of the theme's face stylesheet first. Affine's file is its header comment alone.
- `.gitignore`: `tokens/tokens.theme-*.css`. `package.json` `files`: the same glob. `scripts/build.mjs`: its header names the new files.
- **Checks** (`scripts/token-schema.mjs`: `inputKind`, `THEME_KEYS`, `themeProblems`, `themeBuiltProblems`; `scripts/check.mjs`): see below.
- **Guides**: `tokens/CLAUDE.md` (the folder in the file list, a Consume line, an "Add a theme" step, 56 to 59 lines); `scripts/CLAUDE.md` (the build row names the theme files; the token coverage line rewritten in place to name themes, still 60 lines and 67 words); `kit/CLAUDE.md` (a comment on the snippet's motion link, no new line); the root `CLAUDE.md`'s `tokens/` row names `themes/`. `docs/vocabulary.json`: a `theme` concept, 48 to 49 concepts, whose scope note says `data-theme` is the scheme and `data-affine-theme` the theme.

## Check lines and their fixtures

- `tokens/themes: each of the 3 themes … holds only inputs that exist … and its built tokens/tokens.theme-<id>.css declares exactly its overrides, its colour the source's own` (static). It runs `themeProblems` on the registry and `themeBuiltProblems` on each built file. The second reads the expected steps from the JSON itself, never through `themeCss`.
- `tokens/themes: the theme rules bite (26 fixtures); an elevation override regenerates its casts, faces import first and a material goes by attribute (10 more); and a jig change set becomes a theme they accept while one that pins a derived value is refused` (static). The 26 fixtures, each an edit of the real themes or files:
  - unknown or wrong inputs: an unknown constant; a derived token as an input; `--color-ink` set directly; a scale step set directly; a relief role;
  - wrong values: a px constant given a number; an override equal to its default; one with no reason;
  - colour: a family the source lacks; a scale with no dark family; a role named as a scale;
  - material and elevation: a material off the list; a non-Flat material with no reason; an elevation key that is no elevation constant; an elevation constant under `constants`;
  - shape and registry: faces naming a missing stylesheet; a `formulas` key; Affine with an override; Affine not first; a theme file not in the registry; a registry entry with no file;
  - built files: a file declaring a role it does not override; a file with a step not the source's; a file missing a step; a file with a rule on another selector; Affine's file with a declaration.

  The ten more cover the branches no theme uses yet. An elevation override (`--elevation-ratio: 3`) is accepted, builds a casts rule on the root, its `.scope`s and its `ui-tier`s, and changes `--elevation-h3`; its file passes, and a non-cast in that rule fails. Faces naming `tokens/fonts.css` are accepted and put `@import url("fonts.css")` first, and a file without it fails. `themeAttributes` gives `data-material` for Physical and none for Flat.

  The jig part turns a two-change set into a theme, which the rules accept and whose built file passes, and it refuses a set with `overrides`.
- Browser, per engine, `--only tokens`, on the suite page: `tokens/themes: under each of the 3 themes every derived length of the geometry and type groups (84 tokens, 1008 reads) at 10, 14 and 22px is whole wherever it is whole with no theme (12 fractional with none, the system's own: …)`. It loads each built file, sets the attribute and reads each derived token, shadows aside (D82), as a margin in a scope at each size. Its fixture line, `the wholeness line bites`, builds a theme with `--radius-offset: -6.5px` through `themeCss`. It must find `--control-radius` fractional at all three sizes (12 lengths in all), none of them a no-theme fraction.
  - **This line failed on its first run**, in Chromium and Firefox, and not for a theme. With no theme, 12 readings are already fractional, all in the small group and all documented in its manifest (D35): `--mark-radius-sm` at 10, 14 and 22; `--mark-radius-md` at 10, 14 and 22; `--range-thumb-md` at 10, 14 and 22; `--range-track-lg` at 10 and 22; `--range-track-sm` at 22.
  - So "every derived length stays whole" cannot mean "is whole". The line now holds each theme to the no-theme baseline: a theme may not make a length fractional where it is whole without one. It prints the baseline. That is a pick, not confirmed.
- Browser, per engine, `--only pages`, on the demo: `the demo renders under each of the 3 themes in light and dark…`. For each colour-only theme, in each scheme, every element keeps its box, the share popover open. Each swapped scale repaints the first role that points at one of its steps (neutral: `--color-ink`, accent: `--color-accent`) to that step of its family, read from the JSON for that scheme, and differently from no theme. Its fixture line, `the theme walk bites`, covers two cases: a theme rule that pads a button must move boxes, and a theme file that sets nothing must leave roles unpainted.

What was seen failing first:
- **The built-file rule, upstream:** a `themeCss` output with each step's light and dark swapped gave 47 problems from `themeBuiltProblems`, against 0 as built (a `node` probe in the scratchpad; one step has the same value in both schemes).
- **Static rule:** with the colour group's refusal deleted from a copy of `themeProblems`, a theme setting `--color-ink: red` gave no problem, where the real rule refuses it (`node` probe, scratchpad). The fixture "a colour role set directly" is that case.
- **Browser lines:** the wholeness line failed first in two engines, on the system's own fractions (see above). The demo walk and both fixture lines passed on their first run; each fixture shows the walk failing (164 boxes moved, 4 roles unpainted).

## New sentences (D53)

The builder's, not confirmed:
- each theme's `name`, `sentence` and each family's `reason`;
- the comments of `theme.ts`, `registry.ts` and the three theme files, and the JSDoc of the new functions in `lib.mjs` and `token-schema.mjs`;
- the header of each built file;
- the vocabulary's `theme` definition and scope note;
- the lines added to `tokens/CLAUDE.md`, the rewritten line of `scripts/CLAUDE.md`, the root row and the kit comment.

## Picks, not confirmed

- **The root only.** A theme applies on the root (`:root[data-affine-theme]`), never on a region: every colour role is declared on `:root` and resolves there, so a region that changed the steps would repaint nothing. Nesting would mean re-declaring every role in the theme rule. The plan left it open.
- **The material by attribute.** A theme's material is carried by `themeAttributes` as `data-material` on the root, since CSS cannot set an attribute. A page that links the file and sets only `data-affine-theme` gets Flat.
- **Elevation is constants, regenerated.** No named presets (Massimo's house, hard, diffuse). `elevation` absent means the group's defaults.
- **Faces.** `faces` names a face stylesheet under `tokens/` and the built file `@import`s it. No theme has faces, and no second face stylesheet exists. The check's `--font-mono` line refuses any token CSS but `tokens/fonts.css` that declares `--font-mono`, so a new face stylesheet that sets the mono face would fail it today.
- **The value kinds.** `inputKind` is a number, a px length, a time, or a keyword or function. An override equal to its default is refused ("only what it overrides").
- **What `constants` refuses:**
  - the whole colour group: roles and steps (D75), and the faces and ring tokens that live there;
  - relief roles: a material's;
  - elevation constants: their own field.
  
  Every other group's constants are open (geometry, type, tiers, D81; shell, grid, motion, the materials' numbers).
- **The first themes.** Two swaps, not three: mauve with violet and sage with teal, the brief's examples, the same family in both schemes. Violet and teal are not among Radix's bright scales, so their step 9 carries the white contrast text every scale takes.
- **The status.** Every theme is `experimental`. The type allows `stable`.
- **A theme's steps are Display P3** (the default gamut). The file has no sRGB companion: on a page that links `tokens.color.srgb.css`, a swapped scale is P3 and the rest sRGB.
- **The jig (item 5).** A function, not a command: `themeFromChangeSet(set, { id, name, sentence, reason }, groups)` and `themeSource(theme)` in `scripts/lib.mjs`, named in `tokens/CLAUDE.md`.
  - A change's `to` takes the default's unit (`px` or none), and its reason is the set's `note`.
  - A set with `overrides` is refused.
  - No jig button and no script command: `kit/blocks/jig/` and a new script file are outside the scope.

## Now false in `docs/STATE.md`

- "Tokens: ten groups … built into `tokens/tokens.geometry.css`, `tokens.color.css`, `tokens.motion.css` and the optional `tokens.palettes.css`": there are also `tokens/tokens.theme-<id>.css`, one per theme (three), and the themes registry.
- "The vocabulary (D39). `docs/vocabulary.json`: 36 terms": 49 concepts now (48 before this layer).
- The `check:static` pass count (371): see Proof.

## Found

- **The system already has 12 fractional derived lengths** with no theme, all in the small group (D35). So the brief's "every derived length stays whole" is read as "no worse than with no theme": the orchestrator's or the user's call (see the wholeness line).
- **A theme's faces `@import` is relative** (`url("fonts.css")`). It breaks where a page inlines stylesheets, as `demoHtml` and `siteAssets` do, which L-064 will meet.
- **`lib.mjs` reads the themes registry when it loads.** A broken theme file stops build, check and serve with a throw, not a check line.
- **A theme outranks a page's own step remap.** A page's `:root { --accent-9: … }`, which `tokens/CLAUDE.md` describes, loses to `:root[data-affine-theme]` whatever the link order.

## Not done

- **Not the site.** No Settings Theme field and no Themes tab (L-064).
- **No nesting** (see Picks), **no sRGB companion per theme**, **no named elevation presets**, and **no theme with faces, constants, elevation or another material**, so the browser lines hold the colour-only themes alone. Under a theme that is not colour-only the walk would check its colours and skip its boxes, since a geometry theme moves boxes by design; no such theme exists to run it on.
- **No `exports` entry** in `package.json` for the theme files. `check`'s exports line reads a pattern's target up to the `*` as a path that must exist (`tokens/tokens.theme-` does not), so a subpath pattern fails it. Only `files` names the glob.
- **Two scripts read a generated token file's name as `tokens\.[a-z]+\.css`, which misses `tokens.theme-<id>.css`:** `scripts/rename-counts.mjs` (harmless while no rename is in use) and `scripts/stack.mjs` (outside the scope; the files are ignored by git, so they never show as changes). `check.mjs`'s negative-margin walk reads `[\w-]+` and skips them.
- **Theme files do not "load alone".** They are an overlay that names no `var()` but the casts' `--margin`, and they are not in that line's list.
- **The brief has no "How to finish" section**, though its Proof points to one. The launch message's steps were followed: build, `check:static`, `--only tokens,pages`.

## Proof

- **`npm run build`:** every generated file built, the three theme files among them (13 generated files).
- **`npm run check:static`**, the last run after every edit: exit 0, 415 passes, 0 FAIL, 0 skip. It printed four `stale` lines: the site, the demo and the jig behind their published copies, and the Runs board 5 rows behind. None of those pages reads a theme.
- **`node scripts/check.mjs --only tokens,pages`**, the last run: exit 1. 552 passes (67 in Chromium, 67 in Firefox, the rest static), 0 skip, the same four `stale` lines, and one FAIL: `webkit: the screen is unlocked, so its test mouse lands where it is sent`, "the macOS session is locked (CGSSessionScreenIsLocked): WebKit was not run". **WebKit is unverified.** The four new browser lines passed in Chromium and Firefox. PARTIAL RUN, NOT THE GATE.
- **No screenshots.** No page links a theme, so no page's look changed. Nobody has looked at the two swaps on screen; the demo walk read their colours and boxes only.
