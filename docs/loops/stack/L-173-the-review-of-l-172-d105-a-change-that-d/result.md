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
