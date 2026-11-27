# L-068 result: the review's weak checks

Status: record.

Built in the main checkout, uncommitted. The run logs (`runA.txt`, the fixes taken out; `runB.txt`, the review's mutations; `final-only.txt`) and the probe scripts (`touch.mjs`, `touch2.mjs`, `m.mjs`, which ran Massimo's `castLayers`) are in `shots/` beside this file, ignored by git. They were first written to the session's scratchpad, with the backups of every file a proof changed. No page changed how it looks, so there are no screenshots.

## What each line holds now

1. **Hover media** (`scripts/check.mjs`, the hover-media line). An `@media` prelude counts only when it requires `(hover: hover)` itself (`HOVER_ONLY`): every condition joined by `and`, one of them that feature, nothing negated, no `or`, no second query (an optional `all` or `screen and` first). Five new fixtures: beside another condition (passes), `not (hover: hover)`, `(not (hover: hover))`, a list with a query that does not ask for hover, `or` (each fails). Ten fixtures in all.
   - **The touch line** (browser, per engine, under `--only hover-press` or the full check). A context made with `hasTouch` (Chromium also `isMobile`) loads a page the check answers itself (`kit/test/touch-fixture.html`, a route, no file: the tokens, `reset.css`, `button.css` and `kit.iife.js`), asserts `(hover: none)` and not `(hover: hover)`, taps a `ui-button` and, once `:active` lets go, reads its background and border colour against an untapped twin's. Its fixture is a button with a hover rule under `@media not (hover: hover)` (the review's mutation): after its tap it must not read as at rest.
   - **Firefox:** Playwright takes `hasTouch` there, which reports `hover: none`, takes taps and keeps `:hover` on the tapped element, as Chromium and WebKit do; `isMobile` is not supported there (it is passed in Chromium only). So the line runs in all three engines, and the per-engine counts stay level.
   - **Found while building it:** Chromium holds `:active` for about half a second after a tap, so the first read saw the press look (`button.css`'s `:active` rule, `--color-press`: oklch(0.7948 0.0164 277.707) against the twin's oklch(0.9399 0.0085 278.119)); the line waits for `:active` to let go (5 s bound). `:hover` stays on the tapped element in all three engines, so the fixture still bites.
2. **Casts pinned** (`scripts/check.mjs`, after the generated-casts lines). `H3_AT_14`: the h3 cast at 14px text (M = 5, q = 3.75), six layers, each drop, blur and spread in px and alpha in light and dark, computed by running massimo-v4's own `castLayers(castLevels.popup)` and typed into the check as numbers. The built file's `--elevation-h3` is parsed, resolved at M = 5 and compared: lengths within 1e-9px, alphas within a millionth of their value (they are printed at seven digits). Fixtures: a key layer's spread with its sign flipped, an alpha off in its third digit. The generator is not called.
3. **Themes walked** (`scripts/check.mjs`, the demo's theme walk). Whether a theme is walked for boxes is read from what it changes, not its shape: every theme is walked unless it changes a constant of a geometry or type group (not elevation), which the wholeness line holds instead, or brings faces. The line names the themes walked and the ones left to the wholeness line. New line: a swap with a motion constant (`--motion-duration`) and a rule that pads a button is walked (164 boxes move), and a swap that changes `--radius-slope` is left to the wholeness line.
4. **Prototypes read** (`scripts/check.mjs`, the retired-name line). The folders are `RETIRED_DIRS`, `prototypes` added, and the gathering is `retiredSources(fsys)`, a function over a file system. The line fails if any folder yields no file. Two new fixtures run it on a tree in memory: `prototypes/x/index.html` reading `var(--color-bench)` is named, and a file under `docs/` is not read.
5. **The Materials table derived** (`scripts/site-check.mjs`, `materialSettingsFrom`). Each material's three settings are derived from its scope in `tokens/materials/materials.css`, with comments stripped:
   - **lighting** is lit when a lifted or floating shadow holds a bevel (`--paint-bevel-*`) or a cast (`--elevation-h<n>`);
   - **transmission** is opaque with no backdrop filter. With one, it goes by the strength of the `--materials-*-blur` constant the filter reads: the strongest blur of the five is frosted, a weaker one clear;
   - **delineation** is line when the lifted ground is `transparent`.

   `MATERIAL_SETTINGS` in `site/copy.mjs` must equal that derivation. Five new fixtures:
   - frosted glass written as clear;
   - outline written as fill;
   - physical written as unlit;
   - frosted's blur made weaker than liquid glass's in the CSS, which swaps the two;
   - flat given a cast in the CSS.

   `copy.mjs`'s comment says it is held so.

## Proofs

Each proof used `node scripts/check.mjs --only pages,hover-press`, which runs the static sections and those browser parts in Chromium, Firefox and WebKit. Every file a proof changed was copied to the scratchpad first and copied back after, and `git status` showed no change outside this layer's scope. The build was run again after the generator mutation.

**Fixtures fail first.** In this run each fix was taken back out while its new fixtures stayed. Every line below went red:

| Line | The fix taken out | What failed |
|---|---|---|
| Hover-media fixtures | The old regex | Four of the new fixtures: `not`, `(not …)`, the list, `or`. Each printed "nothing" |
| Retired-name fixtures | `prototypes` removed from the list | "a prototype page reading bench (in memory) is not read" |
| Tabs' input fixtures | The derivation's comparison skipped | All five new fixtures were not caught |
| Theme-walk line, three engines | The old predicate, read from the theme's shape | "moves 0 boxes … the swap with a motion constant was not walked" |
| Touch line, three engines | The context made without `hasTouch` | It threw: "The page does not support tap" |

**The pin's fixtures.** No pin existed before this layer. With the pin in place, its two fixtures must fail and its real line must pass. Both did, in the final run.

**The review's mutations turn the lines red.** In a second run the fixes stayed in and the review's mutations went in:

| The review's mutation | What failed |
|---|---|
| The toast's hover rule moved under `@media not (hover: hover)`, and the button's too | The static hover line, naming `ui-button`'s three rules and the toast's. The touch line in all three engines: "the tapped button draws oklch(0.8386 …), its twin oklch(0.9399 …)". The hover-press suite's rows for both |
| The spread's sign flipped in `elevationCasts`, `lib.mjs` line 41, then built | The pin: "layer 1's spread is 0.1171875px at 14px, Massimo's formula gives -0.1171875", and layers 2 to 4 |
| `var(--color-bench)` added to `prototypes/example/index.html` | The retired-name line: "prototypes/example/index.html names --color-bench" |
| Frosted glass written as `transmission: 'clear'` in `site/copy.mjs` | The tabs' input line: "frosted-glass's transmission is clear, but its scope in tokens/materials/materials.css draws frosted" |
| A motion constant added to `sage-teal.theme.ts` | Nothing, which is correct: that change moves no box. The walk now lists sage-teal among the themes it walked, where before it would have dropped it. The red case is the fixture above, a motion constant together with a padding rule. |

**The touch line before its fix.** The first run of the touch line failed in Chromium alone, on `:active` (see item 1). It passed in Firefox and WebKit.

## Picks, not confirmed

- **Frosted or clear goes by rank, not by a threshold.** No file states a blur strength at which glass stops being clear, so the strongest blur is frosted and any weaker one clear. With one blurred material alone it would read frosted.
- **Delineation reads the lifted ground only.** Outline's flush ground is transparent too. The glass materials' edges are transparent and are not read.
- **A theme with faces is not walked for boxes,** since a face's glyphs may move one. Nothing holds such a theme's boxes now, and no theme has faces today.
- **The touch line taps one `ui-button` only.** The toast and the other hover rules are held by the static line alone.
- **The pin is h3 at 14px only.** The other heights and sizes are still held by the generator and by the browser line's layer count and far drop.

## Found

- `scripts/CLAUDE.md`, item 1 ("Materials … no box moves. Themes (L-063) …") and item 9 do not name the touch line or the cast pin. `site/CLAUDE.md` still says the two tabs' inputs are inputs. Both files are out of this layer's scope and left for the orchestrator.
- **A sentence that could turn false.** A theme with faces is printed as "left to the wholeness line", which holds no face. No theme has faces today.
- **A filter written twice.** `heldWhole` in the theme walk repeats the wholeness line's group filter (geometry and type, not elevation) as a second expression, so the two can drift.
- **One assertion never seen red.** The touch line's `(hover: none)` assertion has not failed: without `hasTouch` the tap throws first.
- **The pin is static only.** No engine reads h3's spread, blur or alphas; the browser line still reads only the layer count and the far drop.
- **The static check was slow.** It ran for several minutes with no new line after the site's colour-reader line; I did not time where the minutes went.
- **The full check was not run,** by the brief. The new browser lines ran only in partial runs.
- **The served tree held the mutations.** During the mutation run the tree the dev server serves held them for about 20 minutes. Each was restored afterwards and the build run again, and `git status` showed no change outside the scope.
- **The earlier records agree.** L-061 to L-064 contradict none of the picks. L-063's record says its browser lines hold only the colour-only themes, which is now no longer so.
