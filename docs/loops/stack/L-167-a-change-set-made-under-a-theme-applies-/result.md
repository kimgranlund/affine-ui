# L-167: A change set made under a theme applies to that theme's file (D101), and the review of L-162 to L-164's notes

Status: done.

Built in place; commit 0d34e709. Scope: `kit/blocks/jig/jig.js`, `jig.manifest.ts`, `jig/jig.src.html`, `jig/CLAUDE.md`, `scripts/lib.mjs`, `scripts/check.mjs`, `kit/test/block-jig.test.js`. Screenshot: `shots/tune-400-chromium.png`.

## Part A (D101)

- `themeFromChangeSet(set, meta, groups, themes = THEMES)` (`scripts/lib.mjs`): with `context.theme` other than affine it deep-copies that theme (id, name, sentence, colour, material, faces, every constant kept) and applies the changes over it: a moved constant replaces the theme's value or is added; one moved back to its default drops its entry (the registry refuses an override equal to its default); an elevation constant goes to `elevation`. An unknown id throws naming it. A set on Affine, or with no `context`, is as before (including the empty-set error).
- `home` of each change (`jig.js`): under Affine the group stylesheet and property as before; under another theme `tokens/themes/<id>.theme.ts <prop>`. `importSet` never reads `home`; `themeFromChangeSet` reads its last word only.
- Copy as prompt: step 2 differs. Under Affine: the stylesheet in `home` and the manifest default, "if the value there is not from, stop". Under a theme: the theme's file only, no group stylesheet or manifest, the same guard against the theme's own entry (or the default where it has none).
- `jig/CLAUDE.md`'s apply steps split the same way.
- Fixtures (`check.mjs`, in the theme-rules line, 12 assertions): moved value, Editorial kept whole, added constant, back-to-default, no change, registry acceptance of each result, `themeSource`, elevation, THEMES not mutated, unknown theme, Affine as before, empty Affine set. Red on today's code: with the theme branch off (`named = false`) six assertions fail (kept whole, added, back to default, no change, registry acceptance, themeSource) and the unknown-theme one.
- Prompt test (block-jig): under Affine a `.css` stylesheet and no `.theme.ts`; under Editorial the theme's file, no `tokens/<group>/<file>.css` anywhere in the text (home included), the guard sentence. Red before (the manifest sentence was absent and `home` named the stylesheet).

## Part B

1. Tune at 400px (a 278px frame): `@media (max-width: 420px)` makes the two end-button groups (`.ends`) take the full row under their label; four buttons are about 221px, the row 239px. Test at a 278px frame: one line and the last right edge inside the panel. Red before (tops 341,341,376,376). Screenshot read: both groups on one line each. Below about 260px they still wrap (flex-wrap kept).
2. `knownTheme(id)`: Affine is a theme without a `themes` part. Test: themes part empty, `[]`, not JSON, removed, whole, each followed by a reconnect and `importSet(changeSet())`. Red before ("context.theme: "affine" is not a theme here").
3. R4 reads `max(M at 10px, border)` as `--margin` computes it. Test: every theme picked with no change, contract failures empty. Red before (square-dense: R4 at 10px, margin -1). **R4 can no longer fail**: the floor makes the reach at least the border, so "the padding is zero or more" holds by the token's own floor. I built it as briefed and invented no other rule; say if R4 should go or become something else.
   Proposed rules failing with zero changes (read from the reviewer's probe p1, unchanged here): Square and Dense P3, P4 (at 22px the card padding 18 is under the group gap 29); Soft and Roomy P1 (at 10px the radius line gives 20, a pill is 9), P3, P4 (54 under 66), P6; Editorial P3, P4 (54 under 62), P6; Glass P1 (10 against a pill of 8). Why: the rules compare lines at 10 and 22px, and each theme moves one side (radius offset, group-gap factor, card factor) by an amount the other side does not follow.
4. Eight L-163 behaviours, each now caught by one of three new tests, each mutation alone red in Chromium and Firefox (WebKit see below): import `from` against the old base; import dropping `base = nb`; import keeping history (Undo disabled after a theme-switching import, enabled after one onto the same theme); the sentence under the picker (each theme's own); `readBase` not restoring the inline dial styles and not restoring the theme (both only show on a refused import that names another theme, so the test refuses one from Affine and from Editorial); a reconnect not clearing the attributes and not clearing the style (the base read is Affine's: empty end reads 0.5 after reconnecting under Editorial).
5. Stage tabs: `.tabs ui-button` sets `--button-text-transform: none` and `--button-letter-spacing: 0em`, so under Editorial a tab is as written (was uppercase, 1.92px) while `#hero` stays uppercase. Both case and tracking: a tracked tab would read as a theme's label, the panel's buttons have neither.

## Picks, not confirmed

- A named theme with no change returns the theme itself (the Affine empty set still throws).
- The first argument's id, name and sentence are ignored under a theme.
- An import that switches theme clears the history (as built in L-165); the picker's switch keeps it (D100). That difference is old and held as it is.
- The 420px breakpoint for the end buttons.

## Not proven

- WebKit: the screen locked during the work. The first `--only block-jig` run (before the mutations) passed every new test in WebKit once unlocked; the mutation runs and later runs report WebKit's "the screen is unlocked" line instead of results. No WebKit mutation result when written; the review of L-165 to L-168 ran each mutation red in three engines.
- The two mutations `known-affine` and `r4-unfloored` and the home/prompt ones were seen red as tests before the build (above), not re-run as mutations after.
- The jig page's own browser lines: see the full-check result in the report.
