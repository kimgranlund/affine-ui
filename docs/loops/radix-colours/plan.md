# radix-colours: the plan

The planner's plan of 2026-11-22, from `main` at 0.29.0, as returned. The user was not asked: every pick is under "Picked, not confirmed". Built in one batch with one gate.

GOAL      Make the default colours the Radix Colors 12-step scales: Slate and Sky in light mode, Sand and Blue (their dark scales) in dark. Aliases `--neutral-1…12` and `--accent-1…12` hold them, and the 11 roles plus the focus ring point at the steps the user confirmed. It must work offline, in a published artifact and in `check`, and a page must be able to remap each mode.

QUESTIONS none

**Checked at the source** (versions pinned):
- **Radix files.** `@radix-ui/colors` **3.0.0** is latest, with 137 files. A light file such as `slate.css` scopes its values to `:root, .light, .light-theme`. A dark file such as `sand-dark.css` uses the same names (`--sand-1`) but scopes them to `.dark, .dark-theme`. Each file then repeats its values in `color(display-p3 …)` under `@supports … @media (color-gamut: p3)`. So the orchestrator's fact 2 holds: Radix's dark values apply only under a class.
- **On-accent colours.** `@radix-ui/themes` 3.3.0 has `--sky-contrast: #1c2024` and `--blue-contrast: white`.
- **`light-dark()` support** (MDN browser-compat-data 8.1.10): Chrome 123, Firefox 120, Safari 17.5.

**Design**
1. **Values live in `color.css`.** The repo holds the default scales as the aliases' own values: one `:root` block, each value written `light-dark(<light hex>, <dark hex>)`. No Radix stylesheet is needed, so the kit works offline, in an artifact and in `check`.
2. **The modes still switch as today.** `color-scheme: light dark` on `:root` follows the OS, and `[data-theme]` forces a mode through `color-scheme`. The three copied blocks are gone.
3. **A page remaps per mode in one declaration:** `:root { --accent-9: light-dark(a, b) }`. A plain `:root` rule wins in both modes; with today's dark blocks it would lose in dark. A subtree with `color-scheme: dark` also renders dark. Remapping an alias on a subtree does not reach the roles, because their `var()` resolves on `:root`.
4. **The roles are the user's table, as written in the manifest defaults:**
   - paper `light-dark(var(--neutral-2), var(--neutral-1))`; bench `light-dark(var(--neutral-1), var(--neutral-2))`
   - track 4, line 6, edge 7, muted 11, ink 12, each `var(--neutral-N)`
   - accent `var(--accent-9)`, tint `var(--accent-5)`
   - on-accent `light-dark(#1c2024, white)`
   - bad `light-dark(#ce2c31, #ff9592)` (Radix red-11 and red-dark-11)
   - `--focus-ring: 2px solid var(--accent-8)`
5. **The pin is a devDependency.** `package.json` gets `"@radix-ui/colors": "3.0.0"` (exact), and the lock file records its integrity hash. A new static check line compares every alias and the bad role against `node_modules/@radix-ui/colors/<file>.css`, the hex block only. No vendored copy and no network in the check.
6. **Each colour value carries its Radix source in its note,** `radix: <light>-<step> | <dark>-<step>` (for example `radix: slate-1 | sand-dark-1`). The colour group's values are now compared like every other group's (today `check.mjs` line 31 skips them).
7. **Other scales come from the CDN, optionally.** For a scale the kit does not hold, a page links `https://cdn.jsdelivr.net/npm/@radix-ui/colors@3.0.0/<scale>.css`. Radix's dark files need its `.dark` class, so a page that follows the OS scheme copies the 12 dark values instead. `tokens/CLAUDE.md` says so.
8. **The no-token fallbacks change, by one rule.** Each role's fallback becomes the CSS named colour nearest its light value in OKLab, choosing among greys only for a neutral role:
   - edge `lightslategray` → `lightgray`
   - track `lightgray` → `gainsboro`
   - accent `teal` → `skyblue`
   - on-accent `white` → `black`
   - tint `gainsboro` → `paleturquoise`
   - bad `brown` → `crimson`
   - focus ring `2px solid teal` → `2px solid deepskyblue`
   - paper, bench, ink, muted and line keep theirs.

   This is seven exact-string replacements keyed on the token name. One scripted command does it, so it is not a fan-out: builders would cost more than the edit.
9. **The jig keeps its own palette.** It sets every `--color-*` role itself, so it should look exactly as before; only its built file changes.
10. **The APCA goal gets easier.** Every default is a literal pair, or a pair of alias references, in one manifest.

**STEPS** (all inline by the orchestrator, one batch, one gate)

**S1: the colour group**
- **Folder:** `tokens/`
- **Files:** `tokens/color/color.css`, `tokens/color/color.manifest.ts`, `tokens/manifest.ts`, `package.json`, `package-lock.json`, `tokens/tokens.color.css` (generated)
- **Contract:**
  - **Constants, 38 in this order:**
    - `--neutral-1`…`12` and `--accent-1`…`12`, each `light-dark(hex, hex)` from slate/sand-dark and sky/blue-dark, each noted `radix: …`.
    - The 11 roles as in design 4. Each note gives the dark step and the fallback, e.g. `dark: neutral-1; fallback: whitesmoke`, with the named colours of design 8.
    - `--font-body` and `--font-display`, unchanged.
    - `--focus-ring: 2px solid var(--accent-8)`, noted `fallback: 2px solid deepskyblue`.
  - **Derived:** none.
  - **Rules:** add "Defaults are `@radix-ui/colors 3.0.0`, sRGB hex only"; "A page remaps an alias on `:root` with `light-dark()`"; "`--color-on-accent` does not follow a remap". Replace the WCAG AA sentence with "contrast not yet machine-checked (APCA, a later goal)".
  - **File shape:** one `:root {}` block, then `/* rules */` with `:root[data-theme="dark"] { color-scheme: dark }` and `:root[data-theme="light"] { color-scheme: light }`.
  - **`tokens/manifest.ts`:** the `default` comment allows `light-dark()` of two literals or two aliases in the colour group.
  - **Version:** 0.30.0.
- **Page observes:** Slate and Sky in light, Sand and Blue in dark, on any page linking `tokens.color.css`.
- **Proof:** in `npm run check:static`, `tokens/color: the manifest matches color.css`, `tokens/tokens.color.css is current` and `tokens/tokens.color.css loads alone` pass.
- **Depends on:** none.

**S2: the check**
- **Folder:** `scripts/`
- **Files:** `scripts/check.mjs`, `scripts/CLAUDE.md`
- **Contract:** none.
- **Changes:**
  - (a) Drop the `g.id === 'color'` skip, so colour defaults equal `color.css`.
  - (b) New line: `tokens/color: every alias and the bad role equal @radix-ui/colors 3.0.0, light and dark`. It reads the installed package, which must be the exact version in `devDependencies` and the version the manifest rule names. When the package is missing it fails with "run `npm install`".
  - (c) `fallbackProblem` for `--focus-ring` takes the expected fallback from its note's `fallback:`. Fixtures at lines 260 and 275 move to `2px solid deepskyblue`.
  - (d) Browser, on the demo, last among its lines: `<engine>: the colour scheme follows prefers-color-scheme and data-theme`. Using `emulateMedia({ colorScheme })` and no attribute, light media gives Slate/Sky and dark media Sand/Blue. `data-theme="light"` under dark media gives Slate/Sky; `data-theme="dark"` under light media gives Sand/Blue. It reads `html` background (paper) and a `ui-button[variant=primary]` background (accent), then restores the media and the attribute.
  - `scripts/CLAUDE.md` is at 60 of 60 lines. Fold (b) into item 1 and (d) into the "prefers-reduced-motion" line ("Two lines emulate media…"). No new line.
- **Proof:** each new line passes. Break each once and restore: one hex in `color.css` and the manifest (b red); `^3.0.0` in `package.json` (b red); a manifest default only (a red); dark paper and bench swapped (d red in all three engines).
- **Depends on:** S1.

**S3: the fallbacks**
- **Folder:** `kit/`
- **Files:** every file the seven old strings appear in:
  - stylesheet and manifest of button, card, checkbox, field, input, number, option, radio, select, slider, switch, textarea
  - `kit/manifest.ts` (comment)
  - `docs/model.md` line 112
  - the S2 fixtures
- **Contract:** in each manifest, `properties` defaults change only in the fallback name, as in design 8.
- **Proof:** `check:static`'s token-block and colour-fallback lines pass. The old strings no longer appear in kit, tokens, scripts or model.md, checked with a grep (dist excluded).
- **Depends on:** S1, and S2 for (c).

**S4: the browser tests**
- **Folder:** `kit/` (test)
- **Files:** `kit/test/browser.test.js`
- **Tests:**
  - (a) `tokens: the roles are the confirmed Radix steps in each mode`. Iframes with `tokens.color.css` at `data-theme` light and dark. The 11 roles plus the focus ring's `outline-color` equal 24 rgb values copied from the package, for example light paper `rgb(249, 249, 251)` and dark accent `rgb(0, 144, 255)`.
  - (b) `tokens: a page remaps an alias per mode`. A `:root { --accent-9: light-dark(#ff0000, #00ff00); --neutral-12: light-dark(…) }` rule moves accent and ink in each mode, and leaves the other roles at their defaults.
  - (c) A `color-scheme: dark` subtree in a light page reads Sand paper.
  - (d) The "each token file loads alone" expectation at line 1778 becomes `rgb(124, 226, 254)`; reset stays `rgb(245, 245, 245)`.
- **Proof:** all pass in three engines. Red once each: dark paper and bench swapped (a); the dark half of the remap dropped (b).
- **Depends on:** S1.

**S5: the demo**
- **Folder:** `demo/`
- **Files:** `demo/index.html`, `demo/demo.js`, `demo/dist/demo.html` (generated)
- **Changes:**
  - A new first card, "Radix colours" (22 Nov 2026 · 0.30.0), holding a named `ui-select` "Scheme": System / Light / Dark. It sets or removes `data-theme` on `<html>`.
  - Remove "No native controls", the oldest card.
  - `.builds a` reads `var(--accent-11)`. Sky-9 as text would be unreadable.
- **Proof:** the demo lines pass: every tag defined, every `ui-select` named and one control tall, the built demo loads from one file. S2(d) passes on it.
- **Depends on:** S1.

**S6: the records**
- **Folder:** `docs/`
- **Files:** `docs/decisions.md` (D26), `docs/STATE.md`, `tokens/CLAUDE.md` (one Consume line on remapping and the CDN), `docs/loops/radix-colours/`
- **Changes:**
  - Measure Lc with the reference package `apca-w3` 0.1.9, installed in a scratch folder outside the repo. Pairs: edge on bench and paper, focus ring on bench, on-accent on accent, muted on paper, in both modes.
  - Write the figures into Q3, and add an entry for the dark focus ring if it is under 30.
  - Update the known gap "tint and line share gainsboro": tint now differs, track and line now share it.
  - List the picks below under "Open decisions" with an id.
- **Proof:** the records lines pass; the entry-file budget passes.
- **Depends on:** S1 to S5.

**Gate (once):** `npm run build`, then `npm run check`.
- Exit 0, no `skip`.
- Expect 711 + 1 static line + 2 kit tests and 1 scheme line per engine; Chromium still has one more line than the others.

**Look** (one Chromium engine, the orchestrator's own eye):
- **Demo, both schemes**, switched with the new select and by emulated OS dark:
  - primary button: sky with dark text in light, blue with white in dark
  - Tab focus ring visible in both
  - input and select borders (edge) in both
  - option hover tint, a failed-submit red, the switch track
  - links in Recent builds legible
- **Jig:** looks as before. Read the console of each page.

**Review:** medium risk (a new check line, a token group rewritten). One reviewer of the whole range, at the gated commit; it does not block the loop.

PARALLEL  None worth starting agents for. S4 and S5 share no file with each other or with S2 and S3, but each is a few minutes' work that depends on S1's values, so the hand-off costs more than the edit. All six steps go to one gate.

**Picked, not confirmed**
1. **No CDN stylesheet at run time.** The default scales are written into `color.css` and checked against the pinned package. This departs from "loaded from the CDN at a pinned version": the decision's "all of them" from the CDN is an option a page links, and its dark files work only under Radix's `.dark` class, so a page following the OS scheme copies the dark values. The upside is that the manifest can be checked against the values after all.
2. **`light-dark()`** replaces the three blocks, raising the Safari floor from 17.4 to 17.5. The alternative is to keep the three blocks; then a page's dark remap has to repeat both dark selectors.
3. **sRGB hex only, none of Radix's display-p3 overrides.** `check` cannot show P3, and WebKit might compute `color(display-p3 …)` and fail an rgb comparison.
4. **On-accent** is `#1c2024` in light (Radix Themes 3.3.0 `--sky-contrast`) and `white` in dark (`--blue-contrast`). It is a literal: it does not follow a neutral or accent remap.
5. **The bad role** is Red step 11 per mode, as a literal; there is no `--red-*` alias.
6. **The fallback rule** (nearest named colour in OKLab, greys only for neutral roles) and its seven changes.
7. **The jig** keeps its own palette.
8. **The pin** is a devDependency, `@radix-ui/colors` 3.0.0 exact, read from `node_modules` by `check`, with the `radix:` note format.
9. **The demo** gets a scheme select, links at accent-11, and the new card in place of "No native controls".
10. **The version and decision number:** 0.30.0 and D26.

**RISKS**
1. **Q3 will very likely come back to the user.** My own APCA 0.0.98G code estimates edge (step 7) at Lc ≈ 24 on bench and 22 on paper in light, and ≈ 10 in dark. The dark focus ring (blue-dark-8 on sand-dark-2) is ≈ 26. All are under the user's 30. These are estimates until S6 measures them with `apca-w3`. Step 7 is not changed; it goes to the user. For comparison: light focus ring ≈ 44, on-accent on accent 78 (light) and 65 (dark), muted 76 (light) and 61 (dark).
2. **`light-dark()` reached through `var()`**, inside the `outline` shorthand and in computed colours, is untested in WebKit and Firefox. S4(a) reads the focus ring's `outline-color` to catch it.
3. **The check now needs `node_modules/@radix-ui/colors`.** A tree without `npm install` gets one FAIL line, by design.
4. **S1, S2(c) and S3 must land together.** On its own, the new focus-ring default makes every component's focus-ring fallback fail. Keying the replace on the colour instead of the token name would break `bench` (white) and `line` (gainsboro).
5. **`scripts/CLAUDE.md` is at its 60-line budget** and `kit/CLAUDE.md` at 59. S2 and S6 must merge lines, not add them.
6. **Known gaps this touches:**
   - "Colour contrast: not machine-checked" stays.
   - "named colours ignore the dark scheme" stays.
   - "tint and line share gainsboro" is fixed, but track and line now share it.
   - "the colour-fallback pattern for the token files skips a fallback with parentheses" does not bite: no token file reads a `--color-*` with a fallback.
   - The rendering changes, so the token-blocks harness's "0 differences" does not apply. The proof is S4(a), S2(d) and the look.

