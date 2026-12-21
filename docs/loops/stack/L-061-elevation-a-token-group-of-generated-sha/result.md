# L-061 result: Elevation, a token group of generated shadows

Status: record.

My first attempt stopped as a plan defect. Massimo's layers have a common denominator of 64 in units of q, so no line in F keeps them whole at 10, 14 and 22px. The user settled it in D82: shadows are paint, six heights, the insets numbered, the casts generated in `scripts/lib.mjs`. This record is the build after that.

## What changed

- **`tokens/elevation/`** (new group, system geometry, in `tokens/registry.ts` after grid):
  - `elevation.css` holds 32 constants, each with its reason. They are Massimo's: ρ 2, β 2, σ ¼, the contact layer's drop q/16 and blur q/8; light C .24, B .22, λ .72, inset B .16 and λ .6; dark .6, .44, .5, .4 and .5; the shade per scheme (rgb(27 28 32), black); each height's scale and key count (h1 ¼ with 3, h2 ½ with 4, h3 1 with 5, h4 1½ with 5, h5 2 with 5); inset-1 ¼ and inset-2 ½, with 3 layers each.
  - Its derived block holds only a comment.
  - `elevation.manifest.ts` mirrors the constants, with `derived: []`, five rules, three layers and six guidance entries (every token: what, use, scales).
- **The generator** (`scripts/lib.mjs`):
  - `elevationCasts(constants)` returns `--elevation-h0` (`none`) to `-h5`, `-inset-1` and `-inset-2`, each a whole box-shadow value.
  - A cast has one contact layer plus N key layers; a recess has N inset layers. Alpha is a `light-dark()` pair, `rgb(<shade> / α)`.
  - `withGenerated` adds the generated entries to the group's `derived`, so every reader of `tokenGroups()` sees them: the catalog, the site, the schema lines and the jig's host tokens.
  - `groupCss` writes them into the derived block of the built `tokens/tokens.geometry.css`, on `:root, .scope, ui-tier`. A cast therefore resolves at each scope's F (the em trap).
  - `tokenFile` and `scoped` read through `groupCss`.
- **The unit:** Massimo's q = 0.75F − 6.75 is exactly ¾ M (M = F − 9) from 10px text up. Every length is `calc(k * var(--margin))` with k = 0.75 × Massimo's multiple. There is no unit token, so the group holds no fractional length outside a shadow.
- **`tokens/manifest.ts`:**
  - `ELEVATIONS` gains h5 (D82), and its comment names each height.
  - `TOKEN_KINDS` gains `shadow`.
  - The axes comment says elevation is now used.
- **`docs/vocabulary.json`:**
  - The elevation term lists h0 to h5, the casts and the insets.
  - The shadow-layer term defines the contact, key, far and inset layers and names the generator.
  - The token-kind term lists `shadow`.
- **The site:**
  - In `site/pages.mjs`, `shadowDrop()` prints a shadow's figure at 10, 14 and 22px as its far layer's drop in px. h0 prints 0.
  - In `scripts/site-check.mjs`, the derived-figure probe reads a shadow's far drop back from its computed `box-shadow` when the token reads as no length. A read that is not a number is now a problem, not a silent pass.
  - **Outside the brief's scope list:** the list does not name `scripts/site-check.mjs` (it names `site` only, for the token sheet). The probe lives in that file, and its static line refuses a blank figure, so a group of non-length tokens had no way to pass without an edit there.
- **Guides:**
  - `tokens/CLAUDE.md` adds elevation to the group list and a line saying the group is generated.
  - `scripts/CLAUDE.md` gains one line for the elevation checks. To stay at 60 lines, I merged two of the kit's lines (barrel and `package.json`).

## Check lines and their fixtures

Static (`scripts/check.mjs`, with the rules `elevationProblems`, `wholeProblems`, `parseLine` and `topLevel` in `scripts/token-schema.mjs`):

1. **`tokens/elevation: the eight casts … generated from the constants, twice alike, never typed, and tokens/tokens.geometry.css holds each as generated`**. It also prints the layer counts: h0 0, h1 4, h2 5, h3 6, h4 6, h5 6, inset-1 3, inset-2 3.
2. **`… the generated-casts rule bites (5 fixtures)`**:
   - a cast typed into `elevation.css`;
   - a hand edit of one alpha in the built file;
   - a changed constant (h3 with 4 keys) set against the built file;
   - h0 not `none`;
   - the generator following its constants (h3 with 4 keys has 5 layers).
3. **`… every length of the group is whole at 10, 14 and 22px but a shadow's … (5 fixtures)`**:
   - a non-shadow fractional length fails: `0.75F − 6.75` gives 0.75px at 10px, which is D82's "a non-shadow length still fails";
   - the same value as a shadow passes (the exception);
   - a shadow length in px fails, since it is not a multiple of M;
   - a length with no line fails;
   - a whole line passes.

   How the skip works: a derived token whose guidance kind is `shadow` is skipped for wholeness, but each of its lengths must be `0` or `calc(<number> * var(--margin))`. Any other derived token needs a plain `aF + b` line that is whole at the three sizes.
4. **The existing line `tokens/elevation: the manifest matches elevation.css`** now reads the stylesheet as built (`groupCss`).

I ran each rule's fixtures directly (scratchpad script) before the check: the typed cast, the edited built file, the px length and the fractional non-shadow length each returned their problem, and the real group returned none.

Browser (`scripts/check.mjs`, on the kit suite page, in every engine when the run is full or names `tokens`):

5. **`<engine>: tokens/elevation: each of the 8 casts parses as a box-shadow with its layer count (insets inset), and in a scope at 10, 14 and 22px its far layer drops its share of that scope's M, in both schemes`**. It also fails a cast whose first-layer alpha is the same in light and dark.
6. **`<engine>: tokens/elevation: the cast line bites`**, two fixtures:
   - h3's value declared on `:root` only, as a cast declared where F is not set would be. In a 22px scope it keeps the root's drop and must fail.
   - `--elevation-h2` read against h3's six layers must fail on its count.
7. **The site's derived-figure probe (changed), proved upstream:** I mutated `shadowDrop` in `site/pages.mjs` to twice the drop and rebuilt. `--only site` then failed in Chromium:

   > FAIL  chromium: site tables render as their model … /tokens/elevation: --elevation-h1 at 10: printed 0.75, the token is 0.375 | …

   I stopped that run, restored the source and rebuilt.

WebKit, by a scratchpad probe (not the check), headless, at 10, 14 and 22px in both schemes: every cast had its layer and inset count. The far drops were 0.375, 0.75, 1.5, 2.25 and 3px at 10px for h1 to h5, and 1.875 to 15px at 14px. Alphas came back as `rgba(r, g, b, a)` and differ by scheme, but WebKit stores them to about three digits (0.096 reads 0.094).

## Screenshots (`shots/`)

- `casts-1400-{light,dark}-{chromium,firefox,webkit}.png`: the eight casts on an over-1 card on the mid ground, at 10, 14 and 22px, from a scratch page. h0 draws nothing. h1 to h5 cast wider halos as they rise, the two insets darken the top edge, and every cast grows with F. At 10px every cast is nearly invisible, since q is 0.75px there. In dark the casts are denser and shorter, as Massimo's constants intend, and on neutral 1 they read only as a darker rim. I read the Chromium and Firefox light shots and the WebKit dark shot; they look alike. I compared no pixels and did not read the other three.
- `site-tokens-elevation-{380,1280}-{engine}.png`, plus `site-tokens-elevation-380-top-chromium.png` (a clip, taken while the `shadowDrop` mutation was built, so its figures are doubled). I read the Chromium 1280, Firefox 380 and Chromium 380 clip.
  - The sheet loads in all three engines, and at 380px the page does not scroll sideways (scrollWidth 380).
  - The Derived table is dominated by its Formula column: each cast's formula runs 450 to 990 characters. At 1280 it wraps to 20 to 40 lines a row, and the page is about 7,200px tall.
  - **At 380px it is unusable:** the table (480px) scrolls inside a 370px body, its Formula column off screen and wrapped so narrow that the table is 14,890px tall and the page 21,646px. The check allows this, as a table under its least width scrolls. How a shadow's formula should print on the sheet (a summary per layer, or the formula folded) is the user's.

## New sentences (D53)

All of these are mine, not confirmed:
- the manifest's summary, five rules, three layer descriptions, six guidance entries and 32 constant notes, which are also the stylesheet's comments;
- the two vocabulary definitions and their scope notes;
- the `tokens/manifest.ts` comments on `TOKEN_KINDS`, the axes and `ELEVATIONS`;
- the `tokens/CLAUDE.md` and `scripts/CLAUDE.md` lines;
- the comments in `lib.mjs`, `token-schema.mjs`, `pages.mjs` and `check.mjs`.

## Picks, not confirmed

- **The unit is ¾ M** (`--elevation-unit-share: 0.75`), not a token of its own. It equals Massimo's q over 10 to 22px. Below 10px M is held at the border, so the shadows hold at 0.75 × 1px rather than shrinking to nothing.
- **Constants for the scale and key count of every height and inset, and for the contact drop and blur.** Brief item 1 names only ρ, β, σ, C, B and λ. These are Massimo's other inputs, named once as D27 asks.
- **Massimo's inset budget and decay are ported as constants** (light .16 and .6, dark .4 and .5). The brief does not name them; "port Massimo's casts as they are" needs them.
- **Massimo's `lean` (0) and his tinted far layer are not ported.** Lean 0 puts every x offset at 0. The tint needs a per-part redeclaration, as nowind also left out.
- **The shade is a literal constant per scheme** (Massimo's rgb(27 28 32) in light, black in dark), not the kit's neutral scale. The geometry file loads alone, and the shade would otherwise need a colour fallback. A theme may swap it (D75).
- **Numbers are printed as JavaScript's shortest round-trip form of the double** (not rounded). Some alphas therefore read `0.39999999999999997` for 0.4, a float artefact of 0.6 / 1.5. Every length coefficient is an exact binary fraction.
- **The casts are baked numbers.** A jig dial on a constant does not move a cast; a rebuild does. The constants sit in `tokens.geometry.css` and so in the jig's host tokens, read by no CSS.
- **The token sheet's figure for a shadow is its far drop.**
- **`shadow` is a new token kind**, and the wholeness rule keys on it.
- **The wholeness line holds the elevation group only.** A kit-wide one would fail today on tokens outside this layer, for example `--mark-radius-md` (0.375F − 1, 2.75px at 10px) and `--range-thumb-md` (5.5px at 10px).

## Now false in `docs/STATE.md`

- **"Tokens: ten groups"** is now eleven, with elevation in `tokens.geometry.css`.
- **The guidance counts:** the geometry tokens with guidance have grown by 40 (8 casts and 32 constants), in 6 entries.
- **`tokens/manifest.ts`'s elevation axis** is h0 to h5 and is used, no longer "declared only".

## Proof

- **`npm run build`:** every generated file built.
- **`npm run check:static`:** exit 0, 410 passes, 0 FAIL, 0 skip. Four `stale` lines: the site, the demo and the jig behind their published copies, and "Affine UI Runs: 3 rows behind the records".
- **The last run, after the review fixes: `node scripts/check.mjs --only tokens,site,pages`:** exit 1, on the same single line:
  - `FAIL  webkit: the screen is unlocked, so its test mouse lands where it is sent`.
  - 595 passes: 413 static, 91 in Chromium and 91 in Firefox, covering the demo and jig lines on the new host tokens, both elevation browser lines with the new count fixture, and the site's table and figure lines. No other FAIL and no skip.
  - The same four `stale` lines.
  - Its static sections are `check:static`'s. The run above it is from before the probe's NaN guard, the count fixture and the vocabulary's `shadow`.
- **An earlier run, `node scripts/check.mjs --only tokens,site`:** exit 1, on one line only:
  - `FAIL  webkit: the screen is unlocked, so its test mouse lands where it is sent`. The macOS session was locked, so WebKit was not run.
  - Chromium had 47 passes and Firefox 47, with no other FAIL and no skip. Each engine passed both elevation browser lines and "site tables render as their model, and each derived figure is its token in a .scope at 10, 14 and 22".
  - The same four `stale` lines. PARTIAL RUN, NOT THE GATE.
- **WebKit:** the browser lines are unverified there, apart from the screenshots above, which WebKit rendered.

## Not done

- **No component reads the group** (brief item 5); L-062's materials will.
- **The jig has no dial** for any elevation constant, and a dial would not move a baked cast.
- **`docs/model.md` says nothing of the shadows.** It is outside the scope.
- **The full check did not run,** as "How to finish" says.
