# L-257 result

Status: built; the cause is narrowed, not found.

## What the evidence says

- The three red logs (`affine-check-80401d1c`, `f4949c77`, `1f7b267a` under the temp folder) show no line of their own besides the failures: the engines' times equal the greens' (suite 93, 42, 100 s in Chromium). The failures cluster: two treegrid clicks, three consecutive `ui-tree` clicks (a click meant for "readme" selected "docs", the first row; one in the indent beside "guide" selected "docs"), and four hover and press drivers on a check box and a switch. Tests between them that need no mouse passed. A cluster in time, in one file, is what an environment episode looks like; a layout race would scatter across files.
- No cause in the kit or the harness was found. Reproduction failed: WebKit's `tree`, `tree-item`, `grid` and `treegrid` files, 66 runs on the suite page (40 beside Chromium and Firefox on the same files at once, and six busy loops on the CPU), 0 red; two full checks in a copy (8,998 passes), 0 red; the load average was 7 to 12 from the other builder throughout. The full-check conditions that were not reproduced are nine browsers at once for five minutes and a lock or sleep mid-run.
- `check` read the lock at its start only. The first red (80401d1c) locked 55 s in, so the start read could not have seen it.

## Built

- `scripts/check.mjs`: WebKit keeps a pointer record per run (`pointerEnv`). After each pointer step (`move`, `down`, `up`, `click`) the page's last mouse position (a capture listener written by an init script) is read back. A landing more than 1px off is sent again, up to three times, 100 ms apart, and counted (`sent again`); one that never lands is recorded (`never landed`). Nothing is thrown, so no test is made to pass or fail by it. The session's lock is also read every 2 s. Every failed WebKit line (kit suite, "each case reaches its state") then says in its detail how many steps were read, how many were sent again, how many never landed (first: sent and seen coordinates, and when), and whether the session stayed unlocked or locked during the run ("unlock the screen and run the check again"). Said when clean too, so a red line with a clean record reads as the kit's.
- `kit/test/cases.js`: `apply()` waits up to `PAUSE_MS` (1000 ms, in timers) for a hover or press state that its driver's move or press has not yet produced; it sends nothing again. A driver that produces no state fails a second later, naming the wait ("within 1000ms"). A wait, not a retry, and a guess: nothing shows the state was late.
- Fixtures (each red under its mutation, run through `check.mjs --only`): the read-back on a stand-in page (a landing off is sent again and counted, one never landing is recorded, a gone page reads nothing, a lock is said): red with the resend removed, with the fault record removed, and with the lock sentence forced. A hover delivered 300 ms after its driver returned is waited for in three engines, and one that never comes fails naming the wait: red in three engines with the wait set to 0.
- `kit/test/harness.js`: unchanged. The harness's `release` already lets up the button before each test.

## Left

- The next red WebKit pointer line will say whether the mouse landed (then the kit or a layout move is to blame: look at the test), landed off after a resend (the environment: the note names the first time and position) or the session locked mid-run.
- `scripts/CLAUDE.md` is at its budget and not in scope; it does not name the read-back. Proposed sentence for line 57 (the drive paragraph): "In WebKit each pointer step is read back, and a failed WebKit line's detail says whether the mouse landed and whether the session locked."
- A pointer step inside an iframe (the page's top window sees no event) would be sent again three times for nothing; no suite test uses one.
- Picks, not confirmed: 1px tolerance, three resends 100 ms apart, 2 s lock sampling, `PAUSE_MS` 1000.

## Moved from docs/STATE.md

Moved unchanged from `docs/STATE.md` by L-280.

- **WebKit's test pointer (L-257, 2026-12-08).** Three batches that day were red on WebKit pointer lines alone (tree grid clicks after a lock 55 s into the run; `ui-tree` clicks and the check box and switch hover and press drivers with no lock), each green on a rerun. Not reproduced in 66 targeted runs and two full checks under load; the cause is not found. Built: WebKit reads back where each pointer step landed and re-sends one more than 1px off up to three times, counted; the lock is read every 2 s; a failed WebKit line says whether the mouse landed, was re-sent, or the session locked; a hover or press case waits up to 1 s for its state. A passing line does not print its re-sends. Picks, not confirmed: 1px, three re-sends 100 ms apart, 2 s, 1 s. `scripts/CLAUDE.md` (at its budget) does not name the read-back.
