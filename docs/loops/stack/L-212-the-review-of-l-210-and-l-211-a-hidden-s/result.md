# L-212 result: the review of L-210 and L-211

Status: record.

1. **Round rule.** `composer.css`: `:has(> ui-icon:only-of-type)` became `:has(> ui-icon:not([hidden])):not(:has(> ui-icon:not([hidden]) ~ ui-icon:not([hidden])))`, so an icon with the `hidden` attribute does not count and a label between two drawn icons keeps its shape; one hidden by a style, which `ui-button` also leaves out of its row, still did. L-213 replaced this selector with the button's own `:state(icon-only)`, which reads the class's row, so every way of hiding an icon is seen. Comment fixed. New test "a button with one drawn icon is round whatever hidden icons it holds..." at 10, 14, 22px: red on the old selector in chromium, firefox, webkit; green after.
2. **Overrun test.** The long-model-name test holds that the model button is not a flex or grid container (text-overflow draws only on a block container). With `display: inline-flex` on it: red in three engines; green without.
3. **Sentences.** "(no box moves while the end cell share is 1)"; L-205 "Glass 11 vs 11"; L-210's and L-211's `result.md`.
4. **Ceiling.** `packageCeilingProblems` (`scripts/lib.mjs`) and a line per package: each file is named by the source-derived set, by the relative imports it reaches transitively, or by a two-entry allowance list with reasons. Fixtures: `components/button/scratch-notes.js`, `tokens.theme-retired.css`, `kit/draft.manifest.ts` each refused.
5. **sideEffects.** Each of the 60 define files is bundled alone and must register its tag; the glob narrowed to `./components/**` and the glob gone are fixtures that must lose tags.
6. **Bin messages.** Packaged `--fresh`, missing and unparsable catalog each print their message, exit 2; one line runs the built bin. Red with the `--fresh` message removed.
7. **Prune.** `buildPackages` removes every file the plan does not name. A line plants `Makefile`, `NOTES` and a nested file: red with the old extension test, green after.
8. **Sentences.** README heading; `scripts/CLAUDE.md` line 40.

Not looked at on screen.
