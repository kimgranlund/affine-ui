# suite-bound: the result

Status: record.

The kit part of `check` had one bound, 60s per engine for the suite page and the checks after it. Three gates went red on it in one hour (carousel, blocks-2-fix, dates-fix) with a message that named no test.

**Cause, measured.** Not a hang. On `main` at b5a2cd2 the suite page takes 53 to 55s in Chromium and Firefox and 45s in WebKit with trusted input, and the checks after it 5s, so any added test or a busy machine passed 60s. The time is spread: the slowest groups (ui-select 6.3s, block-index 4.6s, typeahead 3.8s, ui-listbox, ui-tooltip, ui-hover-card about 3s each) add up to about 40s, and each new component adds about a second. The slowest single tests wait out real timers (a 4s pointer rest in ui-select, the 500 ms typeahead default in four tests).

**Changed.**
- `scripts/check.mjs`: the bound catches a hang, not a slow suite. It fires when no test starts for 20s (`SUITE_STALL_MS`), when the checks after the suite take more than 60s (`SUITE_BOUND_MS`), or when the part takes more than 300s (`SUITE_CAP_MS`). The FAIL says which, how many tests were done, which test was running, and whether the page loaded more than once. A `time` line gives the suite page's time and its checks' time per engine. `SUITE_TIMES=1` prints the slowest groups and tests.
- `kit/test/harness.js`: `test()` sets `window.running` and `window.ran`, calls `window.suiteBeat` and records each test's `ms`.
- `scripts/CLAUDE.md` and one sentence of `docs/STATE.md` name the new bounds.

**Proof.** A probe test that awaits a promise that never settles, appended to `kit/test/disclosure.test.js` and removed after: `FAIL  <engine>: kit suite timed out: no test started for 20s … 12 tests were done and "PROBE: a wait that is never met" was running`, in Chromium, Firefox and WebKit. The full check on this tree passes with the suite page at 53 to 55s.

**Picks.** 20s, 60s and 300s. The slowest test today takes 4.1s.

**Not done.** The suite's own cost: the tests that wait out real timers could inject a short one. A page that hangs in a busy loop cannot answer which test was running; the message then says so (not driven). No fixture in `check` holds the stall bound: the probe was by hand.
