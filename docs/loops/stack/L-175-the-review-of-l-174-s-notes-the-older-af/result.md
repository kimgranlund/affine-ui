# L-175: the review of L-174's notes

Status: record.

Built by the orchestrator, 2026-12-04, at the user's "Yes, build them".

- `scripts/check.mjs`: the two older Affine fixtures of `themeFromChangeSet` ("a set made on Affine is as before", "a set with no change made on Affine is still refused") report through `fixAffine`, so their FAIL text starts "a set made under Affine"; `fixAffine` is defined before them.
- `kit/test/block-jig.test.js`: the prompt test reads the skip sentence (D105) from step 2 alone, the text between the line that starts "2. " and the line that starts "3. ", and holds that both lines exist.
- `scripts/lib.mjs`: `themeFromChangeSet`'s "Throws on" list names a moved change with no note or reason.

Proof: with the sentence moved out of step 2 into step 3 in the Affine branch of `kit/blocks/jig/jig.js`, the prompt test is red in Chromium, Firefox and WebKit ("expected [affine,true,true], got [affine,true,false]"); the old assertion, which read the whole prompt, would stay green. With jig.js restored (byte for byte, `git diff` empty), `--only block-jig` is green.

Left: the fixtures' new prefix was not shown under a mutation (message text only).
