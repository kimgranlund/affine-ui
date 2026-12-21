# L-417: the lane gate's engine gap

## Cause

`engineGapsOk` (scripts/gate.mjs) expected Firefox one pass over WebKit, but two test lines run in Chromium and Firefox and never in WebKit, by design. Every full run since green-97 has Firefox two over WebKit, so the lane gate (`scripts/loop.mjs gate`) refused every green tree. Stack layers (`done`, `batch`) never call it.

## Evidence (.green/green-141/check.log, per-engine pass lines compared by name)

In Firefox and Chromium, not in WebKit:

- `html and jsx bind alike: a keyed list keeps focus and connected elements through a reorder` (kit/test/templates.test.js: `only: 'moveBefore' in Element.prototype`; WebKit has no `moveBefore`). It arrived at green-97: the gap went from one (green-96: 2,700 / 2,699) to two (green-97: 2,717 / 2,715).
- `materials: under forced colours each side of a lit part's border ...` (scripts/check/browser.mjs: `name !== 'webkit'`; WebKit cannot emulate forced colours, L-118, and prints a note instead).

Every other difference is the same line with the engine's name in it (`validate.mjs parses ... as <engine>'s <template>`, the context menu's order, Tab or Alt+Tab, the vitest line). The sweep's guesses (a Firefox-only vitest line, a context-menu line) are disproved: both exist in all three engines. Chromium is one over Firefox by its garbage-collection line. Gaps read from the logs: green-80 to green-96 one; green-97 to green-141 two.

Both lines are deliberate engine conditions, so no WebKit line was restored.

## Fix

- `WEBKIT_ABSENT` in scripts/gate.mjs names the two lines, the file holding each and why. `engineGapsOk` expects Firefox `WEBKIT_ABSENT.length` over WebKit (plus one per stated WebKit skip line, as before) and Chromium one over Firefox. A third such line is added to the list with its reason, or the gate stays red.
- The gap fixtures in scripts/check/kit.mjs moved to the new base, with a case for the old one-gap rule (refused).
- Two check lines: "the lane gate takes the last green batch's pass counts (queue.json greenCounts) for a full run, on each platform stored" and "the gate's WebKit-absent lines (2) are each in the file that holds them".
- The rule's sentences: build-loop/SKILL.md (the gate step, and the push sentence, false since D191), builder.md, scripts/CLAUDE.md; the comment at loop.mjs:69.

## Red then green

- The counts line on the old rule and today's counts: the only FAIL (`npm run check:static`), then pass after the fix.
- Mutation: `base = 1` in `engineGapsOk` turns the counts line and the gate fixtures red. The WebKit-absent line was red once, before its `find` field held the words as the file spells them (the keyed-list row's name has no "html and jsx bind alike" prefix in templates.test.js).
- `npm run check:static`: all checks passed. Its one `stale` line (Affine UI Runs, `board.mjs`) is not this layer's.

## Not run

The full check and WebKit (the batch's). No kit/test file changed, so no per-engine count. The lane gate was not run on a real lane.
