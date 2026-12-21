# L-401 result

Status: record.

The gate accepts a Linux full check and can still fail.

- `scripts/gate.mjs`: `astroLine`, `siteFormLine` and `statedLines(platform)` build each stated Linux skip; `skipsIn(out, platform)` accepts a skip line only when it equals one of them and the platform is linux, and returns `stated` beside `owed` and `refused`. `countsOf` and `withCounts` keep `greenCounts` per platform: the flat keys stay darwin's (so the digest and green-135 hold), Linux's are under `linux`. `engineGapsOk` lets Firefox exceed WebKit by one plus one for each stated WebKit skip line.
- `scripts/check/examples.mjs`, `scripts/site-check.mjs` print the lines through those builders.
- `scripts/stack.mjs`: `PLATFORM` (`STACK_PLATFORM` for fixtures) feeds `skipsIn`, `countsOf` and `withCounts`; a Linux batch compares with Linux's last green and keeps darwin's.
- `scripts/loop.mjs`: the lane gate refuses only unstated skips and uses `engineGapsOk`.
- Fixtures in `scripts/check/kit.mjs`: unit lines for each case and six end-to-end batch cases.
- Mutation: `isStated` accepting any skip on linux turned the gate line red ("an engine not installed on linux"); reverted.
- Proof: the Docker log (11,205 passes; 3,516 / 3,515 / 3,512; 7 stated skips, 0 FAIL) gives `refused` 0 and the gaps ok under linux; under darwin 7 refused.

Found: the old lane-gate rule (Chromium = Firefox + 1 = WebKit + 2) already disagreed with green-135's gaps (1 and 2). The new rule: Chromium = Firefox + 1, and Firefox less WebKit between 1 and 1 plus the stated WebKit lines (the Docker log's gap is 3). Builder's pick, not confirmed.
