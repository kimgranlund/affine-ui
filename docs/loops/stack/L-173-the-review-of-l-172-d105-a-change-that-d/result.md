# L-173 result

Status: record.

## Changed
- `scripts/lib.mjs` `themeFromChangeSet`: a change whose `from` equals its `to` writes nothing under every theme (D105). A set with only such changes needs no note and returns a named theme as it was; made on Affine it is refused as "no changes that moved a value", as an empty set was.
- `scripts/check.mjs`: five fixtures in the D101 block (Affine mixed, Affine only unmoved, Editorial unmoved with a note, Editorial unmoved with no note, Editorial mixed). Entries are written as the jig writes them ("was 0.5, now 0.5" on Affine; Editorial's empty share typed to its own 1).
- `kit/blocks/jig/jig.js`: step 2 of Copy as prompt says to skip a change whose `from` equals its `to`. `jig/CLAUDE.md`: the same in the hand steps; the sentence on how a set dial stops being a change corrected.
- `kit/test/block-jig.test.js`: both Reset scenarios and the single-dial Reset test now hold one Undo step (a further Undo reaches the step before); the false test names, comments and one message corrected.
- `tokens/levels/levels.manifest.ts` and `docs/model.md`: the three dropped rules' sentences deleted (D106); the built site no longer holds "shrinks going outward".

## Red, then green
- Fixtures: with the old `themeFromChangeSet` all five new fixtures fail (`npm run check:static`); with the new one `all checks passed`.
- Tests: a second `remember()` in a dial's own Reset (jig.js 667) fails "a dial's own Reset returns it ... Snap on" and the Reset/Reset-all test in Chromium, Firefox and WebKit; a second `remember()` in Reset all (936) fails the Reset/Reset-all test in the three. Restored, `--only block-jig` exits 0, no FAIL or skip, WebKit ran.

## Picks (not confirmed)
- Affine with only unmoved changes throws (as an empty set did) rather than returning a theme with no constants.
- "Unmoved" is `String(from) === String(to)`, and needs a `from` present.

## Left
- Outside scope: `jig/jig.src.html` line 346 (Snap button's title) and a comment at jig.js 99 say a level grows 1, 2 or 4px per px of text as what Snap stops at, not as a rule; left.
- An import's Undo does not restore font size, tier, label, snap or note (noted by the review, not fixed).

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **D105 and D106 (L-173, 2026-12-03, the user's "Yes, build fixes").** `themeFromChangeSet` skips a change whose `from` equals its `to` under every theme (the theme keeps its value and reason; such changes need no note), and Copy as prompt's step 2 and `jig/CLAUDE.md` say to skip it; five fixtures, red on the old function. A dial's Reset and Reset all are each held to exactly one Undo step (a second `remember()` is red in three engines). The sentences of P3, P4 and P6 are gone from the levels manifest, its site sheet and `docs/model.md`; the review's false sentences are corrected. Pick, not confirmed: under Affine a set of only unmoved changes throws as an empty set does ("a theme with none is Affine"). Left: an import's Undo does not restore font size, tier, label, snap or note; the Snap button's title and a jig.js comment still describe Snap's stops as growing 1, 2 or 4px per px of text (they name the stops, not a rule). The site and the jig were republished from green-68.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-173 (2026-12-03, at cc1aa2fa)** passed it: a full check in a clone, 8,302 passes; real jig exports (34 dials under seven themes, keys in Chromium) through `themeFromChangeSet`, `themeProblems` and `themeSource`, 0 faults where f9ac4630 had 23; 1,701 synthetic sets, 0 faults; ordinary sets identical to f9ac4630 but for the empty-set message; every new fixture and Reset assertion red under its mutation (three engines for the tests); nothing left states P3, P4 or P6 as a rule. The pick stands free: D105 forces nothing more. Notes, not built: the Snap Reset test's "Redo twice" passes a Redo that does nothing (`kit/test/block-jig.test.js` ~550; read the dial between the Redos); the prompt's new skip sentence is held by no assertion; `jig/CLAUDE.md` ~30's `affine` bullet does not say to skip an unmoved change; `themeFromChangeSet`'s comment (`scripts/lib.mjs` ~246) says it throws on any change whose home names no constant, where an unmoved one is skipped, and does not say a change with no `from` counts as moved; two Affine fixtures' FAIL text starts "a set made under Editorial". Built in L-174 (2026-12-04, green-69), which no reviewer has read: the Snap Reset test reads the dial between the two Redos (red in three engines with Redo a no-op); the prompt test asserts step 2's skip sentence under Affine and Editorial (red in three engines without it); `jig/CLAUDE.md`'s `affine` bullet skips an unmoved change; `themeFromChangeSet`'s comment says a moved change, and that a change with no `from` counts as moved; the two D105 Affine fixtures report under "a set made under Affine" (the two older ones too since L-175). Pick, not confirmed: the asserted text is the fragment both prompt branches share.
