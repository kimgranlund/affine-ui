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
