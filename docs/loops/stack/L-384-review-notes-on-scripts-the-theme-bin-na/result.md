# L-384: result

Status: record.

Five review notes on scripts, each with its proof (mutations in `stack.mjs snapshot` copies).

1. `scripts/theme.mjs`: the refusal names a change `ch.path ?? ch.label ?? prop`. New case in packages.mjs, "with only a home, as the README writes it", expects "the change --no-such: its home". Red with `?? prop` removed (the bin line FAIL, `--only pages,tokens`), green with it.
2. packages.mjs: the "another theme" case expects "under Affine", a phrase only the bin's own refusal says. Red with the refusal in `themeFromSet` disabled (`if (false)`): the bin line FAIL; the old text "made under the theme" stayed green on the fallback sentence.
3. examples.mjs: a locked screen prints `owedLine()` under `--webkit-owed`, else a FAIL line, after the engines' lines. Not shown red: the screen was not locked, so the branch did not run here (the batch does not run it either unless locked).
4. entry-files.mjs: the rule fixtures' base is a text in the check, not `ruleFiles[0]`. A breach in a real rules file now fails only its own line.
5. `packages/tokens/README.md`: the example moves `--mg` 1 to 1.2. The bin's CSS linked after the token files in Chromium: control height 32px at 14px text against 30; the README says so.

S2 (a note): the folded breaks in packages.mjs (the sound-set, the bent copy, the refusal cases, the README table) and browser.mjs about 570 stay folded into the real lines; none is a cheap move, so they are listed, not split.

Check: `stack.mjs test L-384 --static` 633 passes; `--only pages,tokens` 803 passes, WebKit owed.
