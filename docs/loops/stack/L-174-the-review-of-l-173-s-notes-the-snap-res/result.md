# L-174: the review of L-173's notes

Built: five notes, no change to `jig.js`.

## Changed
- `kit/test/block-jig.test.js`: the Snap Reset test reads the dial between the two Redos (the first is the typed 1, the second the base again). The prompt test (`the export's base.source …`) also asserts, under Affine and Editorial, that step 2 holds "(skip one whose from equals its to: it moved nothing" (D105).
- `jig/CLAUDE.md`: the `affine` bullet begins "for each change whose `from` differs from its `to` (D105)". 44 of 60 lines (non-blank).
- `scripts/lib.mjs`: `themeFromChangeSet`'s comment says "a moved change whose `home` names no constant (a change with no `from` counts as moved)".
- `scripts/check.mjs`: the two Affine D105 fixtures report through `fixAffine`, prefix "a set made under Affine: ".

## Proofs (jig.js mutated by hand, restored byte for byte, `node scripts/check.mjs --only block-jig`)
- Redo made a no-op (`travel(future, past)` replaced by `void 0`): the Reset test is red in Chromium, Firefox and WebKit (with the other undo tests, which also use Redo). The old test's single read after both Redos was the base either way.
- Step 2's skip sentences removed from both branches: only the prompt test is red, in three engines. Clean run: no FAIL.
- A fixture made to fail (`/no changes/` to `/zzz/`) printed "a set made under Affine: a set of such changes is refused as a set with no change, not written at its default"; restored.

## Check
`npm run build` 0; `--only block-jig` no FAIL in three engines (WebKit ran); `npm run check:static` exit 0.

## Picks
The asserted text is the shared fragment "(skip one whose from equals its to: it moved nothing", true of both branches. Not confirmed.

## Review

Moved unchanged from `docs/STATE.md` by L-280.

- **The review of L-174 (2026-12-04, at 16bd7b3a)** passed it: a full check in a clone, 8,302 passes; the five notes no longer arise; the Snap Reset test red in three engines on a Redo that does nothing, replays two or all, or works once (each green on the old test), the prompt test red on the skip sentence removed under a theme and on Affine; `themeFromChangeSet`'s comment probed true. Notes, built in L-175: the two older Affine fixtures' prefix; the prompt assertion read the whole clipboard text, so a later copy of the sentence elsewhere would have left it unable to fail; the comment's "Throws on" list omitted a moved change with no note or reason (old). Not driven: Redo by keyboard (old). Built in L-175 (2026-12-04, green-70, by the orchestrator), which no reviewer has read: the two older Affine fixtures report under "a set made under Affine"; the prompt test reads the skip sentence from step 2 alone (red in three engines with the sentence moved to step 3); `themeFromChangeSet`'s "Throws on" list names a moved change with no note or reason. **Its review (2026-12-04, at 3c002c28)** passed it: a full check in a clone, 8,302 passes; both older fixtures print "a set made under Affine" under mutation; the step-2 read red in three engines on eight moves of the sentence (deleted, to steps 1, 3, 4 or 5, a lost step number), under Affine and a named theme, each green on the old test; the slice is exactly each branch's step 2; the five throws probed. Note, old: the fixture "a theme that is none is refused" (`scripts/check.mjs` ~329) still reports under "a set made under Editorial".
