# L-370: result

Status: built, uncommitted in the main tree. Four fixes, each with a test red on HEAD's code (Chromium and Firefox; WebKit owed, the screen is locked) and green on the new.

1. `prose.js` `emit` takes `inLink`: an `a` inside an `a` is written as its children only, so an image inside a link is its alt. `treeProblems` fails on an `a` inside an `a`, which the every-prefix test runs over the whole corpus; two corpus sources added.
2. `composer.js` `#submit(focus = true)`; `#flush` passes false, so a send from the queue moves no focus. Enter and Send keep it.
3. `transcript.js`: the `use` that stopped every status on disconnect is gone. The statuses are static nodes in the turns, so they stay; `end()` still replaces one.
4. `prose.js`: an image opener is live whatever `dead` says (`live = op.image || place >= dead`); `![a [b](u)](v)` is one link to `v` with the text "a b". Still one counter, so the L-367 bound holds (PATHOLOGICAL tests green).

Runs: red `check.mjs --only prose-render,block-composer,block-transcript` in a copy with only the sources put back: FAIL in chromium and firefox for the corpus, the prefix stream, the mutation test, the composer and the transcript test. Green: `stack.mjs test L-370 --only prose-render,block-composer,block-transcript,pages,site`: 1049 passes, WebKit owed; `--static`: 593 passes.
