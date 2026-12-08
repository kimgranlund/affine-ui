# L-212: The review of L-210 and L-211: a hidden second icon, the package set's ceiling, the bin's messages

Status: record.

Asked, in these words: "Yes, build fixes"

Scope: `kit/blocks/composer/composer.css`, `kit/test/block-composer.test.js`, `scripts/check.mjs`, `scripts/lib.mjs`, `scripts/validate.mjs`, `scripts/CLAUDE.md`, `packages`, `docs/loops/stack/L-205-d120-the-composer-s-icon-buttons-are-rou`, `docs/loops/stack/L-210-the-review-of-l-201-to-l-205-round-icon-`, `docs/loops/stack/L-211-the-review-of-l-207-package-checks-that-`.

## What to build

The review of L-210 and L-211 (2026-12-08, at 9b697aaf; recorded in `docs/STATE.md`). The user: "Yes, build fixes".

1. **Blocking (L-210, a fault of the orchestrator's brief).** `kit/blocks/composer/composer.css` ~45: `:has(> ui-icon:only-of-type)` counts a hidden icon, while the button's class leaves it out of its row and sets both `icon-start` and `icon-end`. So `<ui-button aria-label="Mute"><ui-icon name="microphone"></ui-icon><ui-icon name="microphone-slash" hidden></ui-icon></ui-button>` in the bar, round before L-210, is now 58×30 with the control radius. Make the round rule reach a button with exactly one drawn icon and both states, whatever hidden icons it holds, and still never a label between two drawn icons. Read how `kit/components/button/button.js` decides what is out of the row (the `hidden` attribute, and anything else it skips) and match it. Test first, red today in three engines: the swap button (either icon hidden, both orders) is round at 10, 14 and 22px; a label between two drawn icons, beside a hidden third, keeps the control radius. Fix the comment at ~6 to match.
2. **The overrun test (L-210).** `kit/test/block-composer.test.js` ~306-308: with the model button `display: inline-flex`, its label paints under the caret and the test stays green. Make it read something that fails then (e.g. the caret's box against the label's clipped extent, or the label part's own box if the button has one; a painted-pixel read if nothing else bites), red under that mutation in three engines, still red under the old three.
3. **Sentences.** `composer.css` ~46: "(no box moves)" → "(no box moves while the end cell share is 1)". L-205's `result.md` ~11: "Glass 10 vs 11" → "Glass 11 vs 11".
4. **The package set's ceiling (L-211).** The source-derived set is a floor: an extra kit file (`kit/components/button/scratch-notes.js`), a theme file no registry names (`tokens/tokens.theme-retired.css`) or a stray manifest (`kit/draft.manifest.ts`) ships with every line green. Hold every shipped file to a reason: named by the source-derived expectation, or in a short explicit allowance list with each entry's reason. Each of the three extras red.
5. **The `sideEffects` line holds one define file (L-211).** With the glob narrowed to `./components/**/*.define.js` it stays green, while a block's define bundles to 0 bytes. Bundle one define file from each folder kind the package holds (components, blocks, shells, any pattern with a define) or all 60; red under that narrowing.
6. **The installed bin's messages (`scripts/validate.mjs` ~629).** In the package: `--fresh` → "affine-ui-validate has no --fresh: it reads catalog.json beside bin/" (exit 2); a missing catalog → "cannot read the catalog: catalog.json is missing beside bin/. Reinstall affine-ui-catalog." (no `bin/lib.mjs` path); an unparsable one → "… is not valid JSON". In the repo, unchanged. A line holds each (run the built bin).
7. **The prune keeps files with no extension (`scripts/lib.mjs` ~1178).** A `LICENSE` or `Makefile` left in `dist/packages/affine-ui` survives `npm run build`, and the check's advice ("npm run build") cannot clear it. Prune every file the plan does not name; a fixture red before.
8. **Sentences.** `packages/affine-ui/README.md` ~20: "From 0.39.0" sits in a 0.39.0 package; head it "From the single 0.39.0 package". `scripts/CLAUDE.md` ~40: "bundles define files that register their tag" → what the line now holds after item 5. L-210's and L-211's `result.md` where these change what they say.

Prove each new line or test red under its mutation, then green. Run `node scripts/check.mjs --only block-composer` (three engines), `npm run check:static`, then `node scripts/stack.mjs done L-212 --only block-composer`. Write `result.md` with each mutation and its result.
