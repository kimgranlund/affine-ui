# L-411: the count and tag headless tests wait for their frame's layout

Status: done (2026-12-14, cloud session).

The batch at a902ec7 (`stack.mjs batch --no-tag`, 1,127 s on 4 CPUs) was red on one line, `webkit: pattern count: without the token files…`: the frame with the token files read its paragraph 72px tall (three lines) where it is 24. The same line passed in the full check just before and in two `--only pattern-count` runs after, so it is a race under load, not a fault: the test read the frame at its `load` event, before WebKit had laid out the frame's 400px viewport. `pattern-count` and `pattern-tag` (the same frame helper) now wait until the frame's `clientWidth` is 400 and two of its frames have passed. Not shown red: the race did not reproduce alone. Twelve other tests build a frame the same way (`grep -l "stage.append(f)" kit/test`); none has failed, so they are left.
