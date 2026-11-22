# Headless restructure: plan 2 (final)

The planner's report of 2026-11-22, verbatim but for the absolute path of the loop's worktree, replaced by "the loop's worktree". The contract for the loop `loop/headless-kit`. Kept here as the run's record.

```
GOAL      Make the kit headless and tree-shakeable. A component's class and its define are separate files, and there is
          no barrel, no kit bundle and no kit.css; a page links each component's CSS, base first. Tokens come as
          geometry, colour and motion files plus reset.css, each loadable alone, with an optional fonts.css. Each
          component declares --<id>-<role> properties over tokens: lengths fall back in em at F = 16, colours to named
          colours. Elements offer `await el.settled`, and `check` enforces import layers. Every component behaves as
          now, and `npm run check` is green in three engines after every merge.

QUESTIONS none
```

**Changes from plan 1:**
- Every question is answered.
- S18 (the async line) is folded into S19, so S18 no longer exists.
- New S22 builds `demo/dist/demo.html`.
- `ui-radio-group` moves from S15 into S12, as a pilot that makes S12's lines bite.
- The barrel-import check line moves from S2 to S6, so S2 touches no script.
- S20 no longer edits `kit/CLAUDE.md`, so it can run beside S19.
- Choices you did not make are marked "picked, not confirmed" in each step and listed under RISKS.

Paths are relative to the loop's worktree. Today's counts: 55 static checks; browser checks: Chromium 161, Firefox 160, WebKit 160.

```
STEPS
```

**S1. The class and its define are separate files**
- **Folder:** `kit/`
- **Files:**
  - the 18 files `kit/components/<id>/<id>.js`: remove the trailing `define(...)`, and `define` from their import;
  - 18 new files `kit/components/<id>/<id>.define.js`;
  - `kit/components/index.js`: import each define file, keep every export;
  - `kit/manifest.ts`, `scripts/check.mjs`, `kit/test/browser.test.js`, `kit/CLAUDE.md`, `scripts/CLAUDE.md`.
- **Contract:**
  - No manifest values change.
  - `kit/manifest.ts`, the doc of `file`: "The class. Importing it registers nothing; `<id>.define.js` beside it registers the tag."
  - A define file is exactly this, with no other statement:
    ```js
    // @ts-check
    /** Registers <ui-x>. */
    import { define } from '../../core/element.js';
    import { UIX } from './x.js';
    define('ui-x', UIX);
    ```
  - A define file registers only its own tag. `option.define.js` does not define `ui-select`, and `radio.define.js` does not define `ui-radio-group`.
  - `kit/CLAUDE.md`: the tree gains `components/<id>/<id>.define.js registers it`. Author step 3 becomes: write `<id>.js` (the class, which registers nothing), `<id>.define.js`, the `.css` and the manifest. Net +1 line, 54 of 60.
  - `scripts/CLAUDE.md` item 2: "…its tag equals its class, and its define file defines it".
- **Proof:**
  - The line `kit/<id>: the manifest matches …` keeps its name. Its define problem moves: the class file and its base hold no `define(` and no `customElements.define`, and `<id>.define.js` exists in the shape above with `c.tag` and `c.class`. Red if a class file still defines, or a define file is missing or has another statement.
  - New browser test, +1 line per engine: "importing a class file registers nothing; a define file registers only its own tag".
    - A fresh frame loads all 18 class files, and every tag must be undefined.
    - It then loads the define files one at a time, in registry order. After each, the set of defined tags must equal the files loaded so far.
    - Red if any class file still defines, or a define file pulls in a neighbour.
  - The frame test near `kit/test/browser.test.js:1553` now loads `select/select.define.js`, and later `option/option.define.js`. Without that it waits for `ui-select` to be defined until the 60 s cap.
- **Depends on:** none.

**S2. Consumers import single files, not the barrels**
- **Folders:** `kit/test/`, `demo/`, `kit/components/`
- **Files:**
  - `kit/test/browser.test.js`:
    - lines 2 to 4 import the core files directly (`../core/signals.js`, `html.js`, `context.js`, `element.js`, `form.js`), every define file, and named exports from class files (`registerIcons` and `setIconSource` from `icon/icon.js`, `TierContext` from `tier/tier.js`, `UITextElement` from `text/text.js`, `place` and `anchored` from `shared.js`);
    - the frame near line 1516 loads `select/select.define.js` and `option/option.define.js` instead of `../components/index.js`.
  - `demo/demo.js`: core imports from `../kit/core/element.js`, `form.js` and `html.js`; the 18 define files; `TierContext` from `../kit/components/tier/tier.js`.
  - Every file under `kit/components/` that imports `../../core/index.js` imports the core file that declares the name instead: `element.js`, `form.js`, `signals.js` or `context.js`.
- **Contract:** none.
- **Proof:**
  - Every existing line stays green, with counts unchanged.
  - A define import left out makes `<engine>: ui-<id> props and defaults match its manifest` red ("not defined"), and makes "the demo loads with no error" red.
- **Depends on:** S1.

**S3. Split token files, beside `tokens.css`**
- **Folders:** `tokens/`, `scripts/`
- **Files:** `scripts/lib.mjs`, `scripts/build.mjs`, `scripts/check.mjs`, `tokens/CLAUDE.md`, `scripts/CLAUDE.md`. Generated: `tokens/tokens.geometry.css`, `tokens/tokens.color.css`.
- **Contract:**
  - No group manifest changes.
  - `lib.mjs` gets `tokenFile(kind)`:
    - group id `color` goes to colour, id `motion` to motion, every other group to geometry, in registry order;
    - each file starts with a GENERATED comment.
  - `tokens/CLAUDE.md`: the tree lists both files as GENERATED.
- **Proof:** +2 static lines, `tokens/tokens.geometry.css is current` and `tokens/tokens.color.css is current`. Red after a group stylesheet changes without a build.
- **Depends on:** none.

**S4. The jig gets its own kit**
- **Folders:** `jig/`, `scripts/`
- **Files:** new `jig/kit.js`; `scripts/lib.mjs`, `scripts/build.mjs`, `scripts/check.mjs`; `jig/CLAUDE.md` (the `/*KIT*/` and `/*KITCSS*/` row); `jig/jig.src.html` (the comment at line 536).
- **Contract:**
  - `jig/kit.js` imports the define file of every registry tag that `jig/jig.src.html` uses, in markup or in script strings, and has `export { registerIcons } from '../kit/components/icon/icon.js';`.
  - `lib.mjs`:
    - `jigKit()` bundles `jig/kit.js` in memory with esbuild: IIFE, `globalName: 'AffineUI'`, minified, es2022;
    - `componentCss(ids)` gives those ids' stylesheets in registry order, each base first and each file once (today's `kitCss()` logic);
    - `jigHtml()` fills `/*KIT*/` from `jigKit()` and `/*KITCSS*/` from `componentCss` of the ids `jig/kit.js` imports.
  - Nothing new is committed except the rebuilt `jig/dist/jig.html`.
- **Proof:**
  - `jig/dist/jig.html is current`, and every jig browser line, stay green.
  - New static line, +1: "jig/kit.js defines every ui-* tag jig/jig.src.html uses". Red if a define import is removed.
- **Depends on:** S1.

**S5. `parse.html` without `kit/dist`**
- **Folders:** `kit/test/`, `scripts/`
- **Files:** `kit/test/parse.html`, `scripts/serve.mjs`, `scripts/lib.mjs`, `scripts/CLAUDE.md`.
- **Contract:**
  - `lib.mjs` `testKit()` bundles in memory an IIFE that imports every registry define file, built from esbuild `stdin`.
  - `serve.mjs` answers `/kit/test/kit.iife.js` with it, built once per server. **Picked, not confirmed:** the path.
  - `parse.html` has `<script src="./kit.iife.js"></script>` in its head instead of `../dist/affine-ui.min.js`.
- **Proof:**
  - The test "ui-select: markup parsed after the kit is defined …" stays green in three engines.
  - Break it once (drop the select's wait for parse end) and see it go red in Chromium.
- **Depends on:** S1.

**S6. Remove the barrels and the bundle**
- **Folders:** `kit/`, `scripts/`
- **Files:**
  - delete `kit/components/index.js`, `kit/core/index.js`, `kit/bundle-entry.js` and `kit/dist/`;
  - `scripts/lib.mjs` (remove `kitBundle`), `scripts/build.mjs`, `scripts/check.mjs`;
  - `package.json`:
    - `exports`: remove `"."` and `"./components"`, add `"./core/*": "./kit/core/*"`, keep `"./components/*"`;
    - `sideEffects`: `["./kit/components/*/*.define.js", "**/*.css"]`;
  - `CLAUDE.md` lines 9 and 48: drop `kit/dist`;
  - `kit/CLAUDE.md`:
    - drop the `components/index.js` and `dist/` tree lines and the "cannot load modules" line;
    - the Consume script becomes one `<script type="module" src="kit/components/<id>/<id>.define.js">` per component;
    - Author step 4: the registry only;
  - `scripts/CLAUDE.md`;
  - `.claude/skills/build-loop/SKILL.md` line 56: drop `kit/dist/`;
  - `.claude/agents/planner.md` line 29: "the registry included".
- **Contract:** none.
- **Proof:**
  - These lines go:
    - `kit/dist/affine-ui.min.js is current`: its file no longer exists;
    - the "kit bundle builds" failure path: nothing is bundled at kit level;
    - the "not exported from kit/components/index.js" problem: nothing is left to export from.
  - New static lines, +2:
    - "kit/ has no barrel: no index.js under kit/, and no file imports one". Red if one is recreated.
    - "package.json exports and sideEffects name only files that exist, and sideEffects matches every define file". Red on a stale export.
  - "every file and script it names exists" stays green for the planner and the skill.
- **Depends on:** S2, S4, S5.

**S7. The motion group**
- **Folders:** `tokens/`, `kit/`
- **Files:**
  - new `tokens/motion/motion.css` and `tokens/motion/motion.manifest.ts`;
  - `tokens/registry.ts` (motion after color), `tokens/manifest.ts`;
  - `scripts/lib.mjs` (`scoped()` skips `motion` as it skips `color`; `tokens.motion.css`), `scripts/build.mjs`, `scripts/check.mjs`;
  - `tokens/CLAUDE.md`;
  - `kit/components/switch/switch.css`, `switch.manifest.ts`;
  - `kit/manifest.ts`. Generated: `tokens/tokens.motion.css`.
- **Contract:**
  - The `motion` group:
    - constants `--motion-duration` (default `0.12s`, "the length of a state change") and `--motion-easing` (default `ease`);
    - `derived: []`;
    - rules: "Not geometry: no line, left out of the jig. Reduced motion stays with each component."
  - `motion.css`: a header comment, then only the `:root { … }` constants block.
  - `tokens/manifest.ts`, the `default` doc: "a number, a px length, a time or an easing keyword".
  - `kit/manifest.ts`, the `tokens` doc: "the tokens its stylesheet reads, other than colour, fonts and the focus ring".
  - switch:
    - `tokens` gains `--motion-duration` and `--motion-easing`;
    - both transitions read `var(--motion-duration, 0.12s) var(--motion-easing, ease)`;
    - the `@media (prefers-reduced-motion: reduce)` rule stays in `switch.css`.
  - `tokens/CLAUDE.md`: the groups list adds motion; "color and motion are not geometry".
- **Proof:**
  - +2 static lines: `tokens/motion: the manifest matches motion.css`, `tokens/tokens.motion.css is current`.
  - New kit test, +1 per engine: the switch track's computed `transition-duration` is `0.12s` and its `transition-timing-function` is `ease`.
  - New check line, +1 per engine: with `page.emulateMedia({ reducedMotion: 'reduce' })` on the suite page, the duration is `0s`. Red if the `@media` rule is lost.
  - The jig's base hash is unchanged. Red if `scoped()` takes motion in.
- **Depends on:** S3.

**S8. `reset.css`, and each token file loads alone**
- **Folders:** `tokens/`, `scripts/`
- **Files:** new `tokens/reset.css`; `tokens/color/color.css`, `tokens/color/color.manifest.ts`, `tokens/type/type-roles.css`, `scripts/lib.mjs`, `scripts/check.mjs`, `tokens/CLAUDE.md`, `kit/test/browser.test.js`.
- **Contract:**
  - `color.css` loses `font-family`, `background` and `color` from `:root`, and the `body { line-height }` rule. Everything else stays.
  - `reset.css`:
    ```css
    /* The page base. Loadable alone: every token has a fallback. */
    :root { font-family: var(--font-body, system-ui, sans-serif); background: var(--color-paper, whitesmoke); color: var(--color-ink, black); }
    body { line-height: var(--line-body, 1.5em); }
    ```
    - **Picked, not confirmed:** the `system-ui, sans-serif` fallback.
  - `color.manifest.ts`:
    - each colour constant's `note` gains `fallback: <name>`, the one place the named fallback is stated (the table is under RISKS):
      - paper whitesmoke, bench white, ink black, muted dimgray, line gainsboro, edge lightslategray;
      - accent teal, on-accent white, tint gainsboro, bad brown, track lightgray;
    - a rule: "The page base (font, background, colour, body line height) is in `tokens/reset.css`".
  - `type-roles.css`: `.t-subtitle` and `.t-kicker` read `var(--color-muted, dimgray)`.
  - Interim: `tokensCss()` appends `reset.css` after the groups, so `tokens.css` and every page still look as now.
- **Proof:**
  - New static lines, +4: "tokens/tokens.geometry.css, tokens.color.css, tokens.motion.css, reset.css each load alone".
    - In each file, every `var()` without a fallback names a property declared in that same file.
    - Every `var(--color-x, Y)` has the Y from the colour manifest's note.
    - Red today on `color.css` (`--line-body`) and `type-roles.css` (`--color-muted`).
  - New kit test, +1 per engine. Four frames, each with only one file at root 16px:
    - geometry: a probe reads `--control-height` as 38px;
    - colour: `--color-accent` is `rgb(12, 111, 120)`;
    - motion: `--motion-duration` is `0.12s`;
    - reset: body line height 24px, root background `rgb(245, 245, 245)`.
- **Depends on:** S3, S7.

**S9. `fonts.css`**
- **Folders:** `tokens/`, `scripts/`
- **Files:** new `tokens/fonts.css`; `tokens/color/color.css`, `color.manifest.ts`, `scripts/check.mjs`, `kit/test/browser.test.js`, `package.json` (`"./fonts.css"` export), `tokens/CLAUDE.md` (one Consume line).
- **Contract:**
  - New colour constants, chosen so nothing changes without `fonts.css`:
    - `--font-display`, default `"Inter", "Segoe UI", system-ui, sans-serif`, the same as `--font-body`;
    - `--font-mono`, default `ui-monospace, Menlo, monospace`, the same as the fallback in `number.css` and `textarea.css`.
  - `tokens/fonts.css`, the only file that redefines the faces and wires roles to them:
    ```css
    @import url("https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Inter+Tight:wght@600&family=IBM+Plex+Mono:wght@400;500&display=swap");
    :root { --font-display: "Inter Tight", "Inter", "Segoe UI", system-ui, sans-serif; --font-mono: "IBM Plex Mono", ui-monospace, Menlo, monospace; }
    .t-display, .t-heading, .t-subheading { font-family: var(--font-display); }
    .t-kicker { font-family: var(--font-mono); }
    ```
  - The demo does not load it.
  - **Picked, not confirmed:** the weights, the URL, the role wiring living in `fonts.css`, and the kicker in mono only through `fonts.css`.
- **Proof:**
  - New static line, +1: "fonts.css changes nothing unless loaded".
    - The `--font-display` default equals the `--font-body` default, and the `--font-mono` default equals the fallback in `number.css` and `textarea.css`.
    - Only `fonts.css` reads `--font-display`.
    - `type-roles.css` sets no `font-family`.
  - New check line on `/demo/`, +1 per engine: the computed `font-family` of a `.t-heading` and a `.t-kicker` equals the `--font-body` stack, and that of a `ui-number` text part equals `ui-monospace, Menlo, monospace`. Red if a default or the wiring leaks.
  - New kit test, +1 per engine:
    - `check` now answers `fonts.googleapis.com` with an empty `text/css` and records the URL, and still aborts `fonts.gstatic.com`;
    - in a frame that links the token files and `fonts.css`, `.t-heading` starts with `"Inter Tight"`, and `.t-kicker` and the number text with `"IBM Plex Mono"`;
    - the pinned URL was asked once.
- **Depends on:** S8.

**S10. Pages link component CSS; `kit/kit.css` goes**
- **Folders:** `kit/`, `scripts/`
- **Files:**
  - delete `kit/kit.css`;
  - `kit/test/index.html`: links every registry component's files, as `cssFiles()` orders them, each once;
  - `kit/test/parse.html`: `select/select.css`, `option/option.css`;
  - `kit/test/browser.test.js`: the two `srcdoc` frames copy the parent page's stylesheet links instead of `../kit.css`;
  - `demo/index.html`: the files of every tag it and `demo.js` use, base first;
  - the header comments of all 20 component CSS files: "A page links this file, after its base's; see kit/CLAUDE.md";
  - `scripts/lib.mjs` (remove the `kitCss()` file, keep `componentCss`), `scripts/build.mjs`, `scripts/check.mjs`;
  - `kit/manifest.ts`, the `css` doc: "a page links it, after its base's file";
  - `package.json`: remove `"./kit.css"`;
  - `CLAUDE.md` lines 9 and 48, `kit/CLAUDE.md` (tree; the Consume block shows one component's link and define), `scripts/CLAUDE.md`, `.claude/skills/build-loop/SKILL.md` line 56 (drop `kit/kit.css`).
- **Contract:** the `kit/manifest.ts` `css` doc, as above.
- **Proof:**
  - `kit/kit.css is current` goes: its file no longer exists.
  - New static line, +1: "each page links the CSS of every ui-* tag it uses, base first".
    - The pages are `kit/test/index.html` (every registry component), `kit/test/parse.html` (its tags), and `demo/index.html` (tags in it and in `demo.js`).
    - Red on a missing link, or a base after its component.
  - Every browser line stays green: demo heights, the select list geometry, the jig.
- **Depends on:** S4, S6.

**S11. Pages link the split token files; `tokens/tokens.css` goes**
- **Folder:** `tokens/`
- **Files:**
  - delete `tokens/tokens.css`;
  - `kit/test/index.html`, `kit/test/parse.html`, `demo/index.html`: link `tokens/tokens.geometry.css`, `tokens.color.css`, `tokens.motion.css`, then `tokens/reset.css` (today's cascade order);
  - `scripts/lib.mjs` (remove `tokensCss`), `scripts/build.mjs`, `scripts/check.mjs`;
  - the seven group CSS headers: "Do not edit the generated tokens/tokens.*.css; run `npm run build`";
  - `package.json` exports: remove `"./tokens.css"`; add `"./reset.css"`, `"./tokens.geometry.css"`, `"./tokens.color.css"`, `"./tokens.motion.css"`;
  - `CLAUDE.md` lines 9 and 48, `tokens/CLAUDE.md` (tree, Consume), `kit/CLAUDE.md` (Consume), `scripts/CLAUDE.md`, `.claude/skills/build-loop/SKILL.md` line 56 (generated: `tokens/tokens.*.css`, `jig/dist/`).
- **Contract:** none.
- **Proof:**
  - `tokens/tokens.css is current` goes: its file no longer exists.
  - S3's and S7's "is current" lines cover the split files.
  - Every browser line stays green.
- **Depends on:** S8, S9, S10.

**S12. Bridge: properties, the fallback rules, and a pilot**
- **Folders:** `scripts/`, `kit/`
- **Files:**
  - `kit/manifest.ts`; `properties: []` in all 18 manifests, with `ui-radio-group` filled;
  - `kit/components/radio-group/radio-group.css`;
  - `scripts/check.mjs`;
  - `docs/model.md`: a new section, "Fallbacks without the tokens";
  - `CLAUDE.md`, `kit/CLAUDE.md`.
- **Contract:**
  - `ComponentManifest.properties: { name: string; default: string; note?: string }[]`. The doc: "its own custom properties, `--<id>-<role>`, each declared on the bare tag with this default; set one on the element to restyle it".
  - Rules, written into `kit/CLAUDE.md` as one line. Each declaration that reads a token reads it through a property:
    - It is declared on the bare `ui-<id>` rule and named `--<id>[-<part>][-<state>]-<role>`.
    - A variant or state that changes a base role redefines that property in its own rule.
    - Exceptions: script-set or private names (`--pn`, `--rows`, `--popup-*`, `--tw`, `--th`, `--at`) and join's `--radius-start` and `--radius-end` keep their names.
    - A property never takes a token's name.
  - `docs/model.md` section:
    - the F = 16 table: slot, icon-lg, nested-height, surface-padding, section-gap, line-body 1.5em; margin, gutter, field-gap 0.4375em; inset 0.375em; row-gap, text-edge, text-label, switch-thumb 0.875em; control-height, dialog-padding, page-margin 2.375em; icon-sm 1em; icon-md 1.25em; control-radius 0.625em; nested-radius 0.1875em; surface-radius 1.0625em; dialog-radius, line-label 1.375em; line-title 1.625em; text-title, mark 1.125em; mark-radius 0.28125em; switch-width 2em; group-gap 1.1875em; border `1px`;
    - on an element whose own font size is a token (label 14px or title 18px at F = 16), a fallback is the value over that size, as an exact `calc(<v>em / 14)`, or a decimal when it terminates;
    - tier tokens fall back at tier 1.
  - Root `CLAUDE.md`, the two rules reworded in place (line count unchanged):
    - "No length literals in a component, except a token's fallback in `em` (its value at F = 16) and a listed property's default. `check` fails on any `px` value above 2 and on any other `em`."
    - "Do not round. … A fallback is an exact ratio, never truncated digits."
  - The pilot: `radio-group` gets `properties: [{ name: "--radio-group-gap", default: "var(--field-gap, 0.4375em)" }]`, and `gap: var(--radio-group-gap)`.
- **Proof:**
  - The static line `kit/<id>: the manifest matches …` gains these problems:
    - the names in `properties` equal the `--<id>-` names (not token names, not a longer id's prefix) that the stylesheet declares or reads;
    - each `default` equals the bare-tag declaration, or, for a property only read, the fallback of each of its `var()`s;
    - for a component with properties, every token `var()` sits in a custom-property declaration and has a fallback;
    - every `em` is inside a token fallback or is a listed default;
    - every colour fallback equals its manifest note.
  - New check line per component with properties, per engine:
    - The name is `<engine>: ui-<id> without the tokens lays out as with them at 16px`.
    - On the suite page, one frame links the token files and the component CSS at root 16px; another links the component CSS only.
    - Each frame renders the manifest `example`, again with each enum prop value and each boolean prop set on its root, with the define files of the tags used and `setIconSource(null)`.
    - Every element's rectangle, padding, border widths, radii, gaps, font size and line height must agree within 0.01px.
    - +1 per engine (radio-group).
  - Break once, giving the pilot `0.5em`, and see red.
- **Depends on:** S11.

**S13 to S16. Properties, in four groups**
- **Folder:** `kit/`
- **Files:** each component's `.css` and `.manifest.ts` (`properties` filled).
- **Contract:**
  - `tokens` and `colors` are unchanged.
  - Fallbacks come from the `docs/model.md` table and the colour notes.
  - The lists below give the role names. Each default is the token named, with its fallback.

**S13 (button, icon, join, card, stack, tier)**
- **button**
  - Properties: `--button-height` (control-height), `--button-padding-inline` (text-edge − border), `--button-gap` (gutter + margin), `--button-icon-margin` (−margin), `--button-radius` (control-radius, used as `var(--radius-start, var(--button-radius))`), `--button-border-width`, `--button-border-color` (edge), `--button-bg` (bench), `--button-fg` (ink), `--button-focus-ring` (`var(--focus-ring, 2px solid teal)`), `--button-sm-min-width` (`var(--nested-height, calc(24em / 14))`), `--button-sm-font-size` (`var(--text-label, 0.875em)`).
  - Variants redefine bg, border colour and fg as today: primary accent and on-accent; quiet transparent; pressed tint and ink.
  - `[size=sm]` redefines height, padding-inline, gap, radius and icon-margin with fallbacks over 14, and keeps its own `border-radius: var(--button-radius)`, which does not follow join.
  - `[size=sm] > ui-icon` keeps its token overrides, now with fallbacks: `--slot: var(--nested-height, calc(24em / 14))`, and the three `--icon-*` as `var(--text-label, 1em)`.
- **icon:** `--icon-box-size` (slot); `--icon-glyph-size` (icon-md; redefined as icon-sm and icon-lg by `[size]`).
- **join:** `--join-radius` (control-radius); `--join-overlap` (−border).
- **card**
  - Properties: `--card-gap`, `--card-padding` (surface-padding − border), `--card-border-width`, `--card-border-color` (line), `--card-radius` (surface-radius), `--card-bg` (bench), `--card-heading-font-size` (text-title), `--card-heading-line-height` (`var(--line-title, calc(26em / 18))`), `--card-description-fg` (muted), `--card-actions-gap` (row-gap).
  - `[level=dialog]` redefines padding, radius and border colour.
- **stack:** `--stack-gap` (group-gap), redefined by `[row]` and each `[gap]` value.
- **tier:** `properties: []`.

**S14 (`text/`, input, number, textarea)**
- `text.css` is unchanged.
- **input**
  - Root: `--input-height`, `--input-gap`, `--input-padding-inline` (inset), `--input-border-width`, `--input-border-color` (edge; redefined to bad when user-invalid), `--input-radius`, `--input-bg` (paper), `--input-fg`, `--input-focus-ring`, `--input-text-padding-inline` (margin), `--input-placeholder-fg`, `--input-icon-fg` (muted), `--input-switch-margin` (`(slot − mark) / 2`).
  - kbd, with fallbacks over 14: `--input-kbd-height`, `--input-kbd-padding-inline`, `--input-kbd-border-color` (line), `--input-kbd-radius`, `--input-kbd-bg` (bench), `--input-kbd-fg` (muted), `--input-kbd-font-size` (`var(--text-label, 0.875em)`).
- **number:** the same root set; `--number-padding-inline` (text-edge − border); `--number-icon-padding-start` (inset); `--number-unit-font-size`, `--number-unit-fg`; `--number-text-font` (`var(--font-mono, ui-monospace, Menlo, monospace)`); `--number-placeholder-fg`; `--number-icon-fg`.
- **textarea**
  - The private `--line` is renamed `--textarea-line-height` (line-body).
  - Root: `--textarea-min-height` (today's `max()`, with `--rows` kept), `--textarea-border-width`, `--textarea-border-color`, `--textarea-radius`, `--textarea-bg`, `--textarea-fg`, `--textarea-focus-ring`, `--textarea-text-padding` (`inset` and `text-edge − border`), `--textarea-placeholder-fg`.
  - `[mono]`:
    - writes `font-family` and `font-size: var(--text-label, 0.875em)` directly;
    - sets `--textarea-line-height: calc(1.5 * var(--text-label, 1em))`;
    - redefines min-height and text padding with fallbacks over 14.

**S15 (`toggle/`, checkbox, switch, radio)**
- `toggle.css` keeps only its token-free rules. Its gutter, slot, nested-radius and focus-ring reads move into `checkbox.css` and `switch.css`.
- **checkbox:** `--checkbox-gap`, `--checkbox-min-height` (slot), `--checkbox-radius` (nested-radius), `--checkbox-focus-ring`, `--checkbox-mark-size` (mark), `--checkbox-mark-margin`, `--checkbox-mark-border-width`, `--checkbox-mark-border-color` (ink), `--checkbox-mark-radius` (mark-radius), `--checkbox-mark-bg` (paper), `--checkbox-glyph-size` (mark − 4·border), `--checkbox-checked-fg` (on-accent). The checked state redefines the mark's bg and border colour to accent.
- **switch:** the same root four; `--switch-track-width` (switch-width), `--switch-track-height` (mark), `--switch-track-margin`, `--switch-track-padding`, `--switch-track-radius`, `--switch-track-bg` (track; checked: accent), `--switch-duration` (`var(--motion-duration, 0.12s)`), `--switch-easing` (`var(--motion-easing, ease)`), `--switch-thumb-size` (switch-thumb), `--switch-thumb-bg` (bench), `--switch-checked-shift`. The `@media` rule stays.
- **radio:** the root four; mark size, margin, border width, border colour and bg as for the checkbox; `--radio-dot-size`; `--radio-checked-dot-bg`.

**S16 (select, option, slider, field, field-group)**
- **select**
  - Root: height, border width, border colour, radius, bg, fg, focus ring.
  - `--select-value-padding-inline`, `--select-value-icon-padding-start`, `--select-placeholder-fg`, `--select-icon-margin`, `--select-icon-fg`, `--select-chevron-size`, `--select-chevron-margin`, `--select-chevron-fg`, `--select-chevron-glyph-size`.
  - List: `--select-list-offset`, `--select-list-padding`, `--select-list-max-height` (keeps `--popup-space`), `--select-list-border-color`, `--select-list-radius`, `--select-list-bg`, `--select-list-fg`.
- **option:** `--option-height`, `--option-gap`, `--option-padding-inline`, `--option-radius`, `--option-fg`, `--option-active-bg` (tint), `--option-disabled-fg`.
- **slider:** `--slider-width` (`12em`, no token, listed), `--slider-height`, `--slider-thumb-width` (text-edge), `--slider-track-height` (margin + border), `--slider-fill` (ink), `--slider-track-bg`, `--slider-thumb-height` (slot), `--slider-thumb-radius` (margin), `--slider-thumb-bg`, `--slider-focus-ring`, `--slider-focus-radius`. `--tw` and `--th` read the new properties.
- **field**
  - `--field-stack-gap` (field-gap), `--field-label-padding-inline` (`var(--text-edge, 1em)`), `--field-label-font-size` (text-label), `--field-label-line-height` (`var(--line-label, calc(22em / 14))`), `--field-help-fg` (muted; invalid: bad), `--field-label-inline-min-height` (`calc(38em / 14)`), `--field-label-inline-fg`.
  - `--field-label-width` stays read only, with default `calc(4 * var(--control-height, 2.375em))` and the note "read, not declared: set it on any ancestor".
- **field-group:** `--field-group-gap`, `--field-group-rule-gap`, `--field-group-rule-width`, `--field-group-rule-color` (ink), `--field-group-heading-font-size`, `--field-group-heading-line-height` (`calc(22em / 14)`), `--field-group-heading-tracking` (`0.16em`, no token, listed), `--field-group-heading-fg`.

**S13 to S16, proof:**
- S12's static problems now bite on each converted component.
- Each group adds one headless line per component per engine: S13 +6, S14 +3, S15 +3, S16 +5. Red on a wrong ratio or a missing fallback.
- Every geometry line (heights at 10, 14 and 22px, the select geometry, jig rules) stays green.

**Depends on:** S12.

**S17. Every component is converted**
- **Folder:** `scripts/`
- **Files:** `scripts/check.mjs`, `scripts/CLAUDE.md`.
- **Contract:** none.
- **Proof:**
  - S12's rules stop exempting a component without properties, unless its stylesheet reads no token (tier).
  - The headless line runs for all 18 components. Red if one is left.
- **Depends on:** S13, S14, S15, S16.

**S19. `el.settled`, and the async line (S18 folded in)**
- **Folder:** `kit/`
- **Files:**
  - `kit/core/element.js` (with its header), `kit/core/signals.js` (with its header);
  - `kit/components/select/select.js`;
  - the manifests of select, input, number, textarea, field and icon;
  - `kit/test/browser.test.js`, `kit/test/parse.html`, `kit/CLAUDE.md`.
- **Contract:**
  - `signals.js` exports `scheduled()`: whether an effect flush is queued.
  - `UIElement` gets `get settled()`, a `Promise<undefined>`:
    - disconnected: `Promise.resolve()`;
    - otherwise, one promise per pending period: repeated reads return the same object until it resolves, then a new read starts a new period;
    - the period loops: await the effect flush, then one more microtask, so observer deliveries queued in that checkpoint run first; it repeats while a flush is scheduled or a hold is open, and ends at once if the element disconnects;
    - with nothing pending, it resolves after the next flush.
  - Protected `hold(promise)`: `settled` also waits for it. Holds clear on disconnect.
  - The select holds a promise that its `readystatechange` settle resolves, while parsing.
  - It does not wait for the field's whenDefined, or for an icon's fetch.
  - `updated` stays (the effect flush only).
  - Notes in the six manifests:
    - select, wherever it says "before the next microtask" or "when the observer delivers": "settled when `settled` resolves";
    - input, number and textarea: their label notes likewise;
    - field: "`settled` does not wait for an element that is not defined yet";
    - icon: "`settled` does not wait for an icon file".
  - Every known select gap stays as written.
  - `kit/CLAUDE.md`, the Timing line replaced: "A manifest states a moment as 'settled when `settled` resolves'; tests `await el.settled`. It waits for effects and observers, never for the network or an undefined element; a disconnected element is settled at once. Deferred work is a promise: use `async` and `await`, except `field.js`'s weak-reference callback."
  - **Picked, not confirmed:** the names `hold` and `scheduled`.
- **Proof:** about +6 per engine, only new tests:
  - On every registry tag: `settled` is the same object within a period, resolves to `undefined`, and is new after.
  - With a flush pending, a disconnected element's promise resolves before it and a connected one's after.
  - Select: the value attribute and a list rebuild in one task, with `settled` read both before and after the mutations. The value part shows the old text before the await and the new after. Red if the period does not wait for the observer.
  - Select in `parse.html`: an inline script at the end of the body records `readystatechange` before `p1.settled` resolves. Red without the hold.
  - `ui-input`: a `<label for>` added; the text part is named after the await, not before.
  - `ui-field` with an `<x-never>` control: `settled` beats a 200ms timer.
  - `ui-icon` with `fetch` stubbed to never answer: `settled` beats 200ms.
- **Depends on:** S17.

**S20. The dependency check**
- **Folder:** `scripts/`
- **Files:** `scripts/check.mjs`, `scripts/CLAUDE.md`.
- **Contract:**
  - Layers, lowest first: tokens; `kit/core`; `kit/components`; `kit/recipes` and `kit/blocks`; `kit/shells`. Pages are `demo/`, `jig/` and `kit/test/`; they may import anything.
  - A `.js` file in a layer may import (static `import` or `export … from`, or `import('…')` with a string) only from its own layer or lower ones.
  - `kit/(blocks|shells)/<x>/components/**` may be imported only from inside `<x>`.
  - **Picked, not confirmed:** `kit/test/` as a page, and the private folder's name.
- **Proof:** +1 static line, "no file imports from a higher layer or another block's private folder". Break it once with an import of `../components/shared.js` in `kit/core/html.js`.
- **Depends on:** S6.

**S22. The published demo is a built file**
- **Folders:** `demo/`, `scripts/`
- **Files:** `scripts/lib.mjs` (`demoHtml()`), `scripts/build.mjs`, `scripts/check.mjs`, `demo/CLAUDE.md`, `CLAUDE.md` lines 9 and 48, `scripts/CLAUDE.md`, `.claude/skills/build-loop/SKILL.md` line 56 (adds `demo/dist/`). Generated: `demo/dist/demo.html`.
- **Contract:**
  - `demoHtml()` takes `demo/index.html` and:
    - replaces each `<link rel="stylesheet" href>` with a `<style>` holding that file;
    - replaces `<script type="module" src="./demo.js">` with an inline module of `demo.js`, bundled by esbuild (esm, minified; refuse `</script`);
    - adds a GENERATED comment after the doctype.
  - `demo/CLAUDE.md`: the tree adds `dist/demo.html GENERATED: publish this, never edit`.
- **Proof:**
  - +1 static line: `demo/dist/demo.html is current`.
  - +1 per engine: "demo/dist/demo.html loads with no error, defines every ui-* tag it holds, and a ui-button is 30px tall at 14px text". Red if a sheet or the script is not inlined.
- **Depends on:** S11. It is rebuilt by later steps automatically.

**S21. Version and decision record**
- **Folders:** `docs/`, `demo/`
- **Files:** `package.json` and `package-lock.json` (version `0.28.0`), `docs/decisions.md`, `demo/index.html` (a "Recent builds" card, removing the oldest).
- **Contract:**
  - The demo card: "Headless kit", 0.28.0, a `ui-button` restyled by `--button-bg`.
  - **D23:**
    - **What:** the headless kit:
      - no barrels; `<id>.js` and `<id>.define.js`;
      - no bundle and no `kit.css`;
      - the split token files and `reset.css`, each loadable alone;
      - `--<id>-<role>` properties, with em fallbacks at F = 16 and named colours;
      - `el.settled`, and the layer check.
    - **Why:** the user, 2026-11-22.
    - **Consequences:**
      - breaking imports: `"."` becomes `"./core/*"`, and `./components`, `./kit.css` and `./tokens.css` are gone;
      - the fallbacks match only at 16px;
      - named colours ignore the dark scheme;
      - the jig and the demo are built single files.
  - **D24:**
    - **What:** an optional `tokens/fonts.css` from Google Fonts, a second run-time CDN.
    - **Consequences:** a page without it renders as before; the demo does not load it; `check` answers font hosts itself.
- **Proof:** `jig/dist/jig.html is current` and `demo/dist/demo.html is current` after a rebuild (`__VERSION__`); "the jig refuses a change set made against another base" stays green.
- **Depends on:** every other step.

```
PARALLEL
```

- S2 can run together with S3: they share no file. S4 and S5 each share `scripts/lib.mjs` with S3, so they go in series.
- S13, S14, S15 and S16 can run together. They share only generated files (`demo/dist/demo.html`, `jig/dist/jig.html`): take either side and rebuild, per the skill.
- S19 and S20 can run together: S20 no longer edits `kit/CLAUDE.md`.
- Every other step goes in series, because it touches `scripts/check.mjs` or `scripts/lib.mjs`.
- Order:
  1. S1
  2. S2 together with S3
  3. S4
  4. S5
  5. S6
  6. S7
  7. S8
  8. S9
  9. S10
  10. S11
  11. S22
  12. S12
  13. S13 to S16 together
  14. S17
  15. S19 together with S20
  16. S21

```
RISKS
```

**Picked, not confirmed (for STATE's open decisions):**
- **Named colour per token** (nearest in sRGB distance):

  | Token | Light value | Fallback |
  |---|---|---|
  | paper | `#f4f6f7` | whitesmoke |
  | bench | `#ffffff` | white |
  | ink | `#16212b` | black |
  | muted | `#5b6b78` | dimgray |
  | line | `#d3dbe1` | gainsboro |
  | edge | `#7f8d99` | lightslategray |
  | accent | `#0c6f78` | teal |
  | on-accent | `#ffffff` | white |
  | tint | `#cfe6e8` | gainsboro (the same as line: an active option and a pressed button lose their tint) |
  | bad | `#a3341f` | brown |
  | track | `#cfd7dd` | lightgray |

  `.t-subtitle` and `.t-kicker` use dimgray. The focus ring falls back to `2px solid teal`.
- **Names that avoid a token:**
  - `--field-stack-gap`, not `--field-gap`;
  - `--switch-track-width`, not `--switch-width`;
  - `--switch-thumb-size`, not `--switch-thumb`;
  - `--icon-glyph-size` and `--icon-box-size`, not `--icon-sm`, `--icon-md` or `--icon-lg`.
- **Other names:**
  - kept as they are: `--field-label-width` (read only), `--radius-start` and `--radius-end`;
  - renamed: textarea's `--line` to `--textarea-line-height`;
  - `--<id>-<state>-<role>` for a role that exists only in a state;
  - `opacity: 0.45` stays a literal: no token exists for it.
- **Fonts:** the weights, the URL, the wiring inside `fonts.css`, and the reset's `system-ui, sans-serif` fallback.
- **Paths and helpers:** `/kit/test/kit.iife.js`; `hold()` and `scheduled()`; `kit/test/` as a page layer; `kit/(blocks|shells)/<x>/components/` as the private folder.

**Left to the user:** `.claude/settings.json` still denies `./kit/dist/**` and `./tokens/tokens.css`, which no longer exist. It does not deny `demo/dist/**` or `tokens/tokens.*.css`. `check` does not read this file.

**Known gaps this touches:**
- The parse-end test bites in Chromium only (S5, S19).
- Every select settling gap stays by design (S19).
- Placement under CSS `zoom`: S12's frames must not use `zoom`.
- `field.js`'s `whenDefined` callback is not touched, because the Chromium GC line guards its weak references.

**Firefox line-height cycle** (`tokens/CLAUDE.md`): a property that drives `line-height` from a token on an element that is also a `.scope` or `ui-tier` voids the tokens. Watch card, field and textarea in S13 to S16.

**Headless test reach:** it renders the `example` plus each enum and boolean value. States that change only colour (invalid, checked) are covered by the static fallback rule, not by layout.

**Budgets:** `kit/CLAUDE.md` goes 53 → 54 (S1) → 51 (S6), then ±0 for S10, S11 and S19, and 52 after S12. The root and the skill stay at 54: edit lines in place.

**The jig:**
- Its hash stays the same, because `scoped()` reads only each group's first file and skips colour and motion.
- `/*HOMES*/` gains the motion constants. They are harmless, and the jig is rebuilt.
