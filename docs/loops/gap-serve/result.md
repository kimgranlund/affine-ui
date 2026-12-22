# gap-serve: faults of the dev server and the check harness

All four items are done. None was already done on HEAD.

Tests: `scripts/test/serve.test.mjs` (6 Node tests, no browser), run by `scripts/check/browser.mjs` above its `--static` guard, so `check:static` runs it too. It is spawned there and not from `check/prototypes.mjs` because no lane record says who owns that file.
Red first: with each seam added but holding HEAD's behaviour, every test then written (5) failed. After the fixes all passed.
The bundle test was then split in two, because the test kit's count failed before the jig's was read. With the reuse line of `keptUntilChanged` removed, both fail on their own (`test kit builds`, `jig bundle builds`: `2 !== 1`); restored, 6 of 6 pass.

| Item | Done | Test (red, then green) | End to end |
|---|---|---|---|
| 1. A long-lived server's test kit goes stale | `keptUntilChanged` (`build/bundles.mjs`): kept until a file esbuild read changes its time or size | "the next request for the test kit after an edit" (red: `'one' !== 'two'`); "a bundle that fails is not kept" | A line appended to `tier.define.js` is in the next response of a running `serve`; file restored |
| 2. A failed test-kit build's text is not printed | `testKitAnswer` and the line "serve: the test kit ... builds" (`check/browser.mjs`) | "a test kit that does not build fails the check with the build's text" (red: `true !== false`) | With `testKit` made to throw: `GET /kit/test/kit.iife.js answered 500: LANE-FAULT kit` |
| 3. `jigBundle()` built more than once | The same cache: one build for `jig/dist/jig.html` and the site's copy | "the jig bundle is built once while no source changes" (red: `2 !== 1`) | `jig/dist/jig.html` has the same SHA-256 before and after |
| 4. A throw in the kit part's `goto` or wait | `shardResults`: waits for every page, then throws the first error on, so only "kit suite failed: <text>" prints | "a throw on a suite page reaches the caller with its text" (red: no rejection) | Before: "kit suite finished" and more FAILs per engine. After: one "kit suite failed: page.goto: ..." in Chromium and Firefox |

End-to-end runs are `node scripts/check.mjs --only tier` with a temporary fault (the suite's `goto` to `http://127.0.0.1:1/`), removed after.
WebKit's `goto` to that address never returns, so it prints its one "kit suite timed out" line, before and after.

The lines themselves:

```
before   FAIL  chromium: kit suite finished
         FAIL  chromium: ui-tier props, defaults and phrases match its manifest
         FAIL  chromium: ui-tier examples run
         (Firefox the same, and its parser-form line)
after    FAIL  chromium: kit suite failed: page.goto: net::ERR_UNSAFE_PORT at http://127.0.0.1:1/kit/test/?only=
         FAIL  serve: the test kit /kit/test/kit.iife.js, which the suite's parser and touch pages load, builds
                 GET /kit/test/kit.iife.js answered 500: LANE-FAULT kit
```

## The determinism line (follow-up)

The cache first also fed the determinism line's second build, so that line compared one bundle with itself. `jigBundle.forget()` in `scripts/check/build.mjs`, before the second build, drops it: each build bundles once.
Proof, with `performance.now()` added to the jig bundle as a scratch edit: the line FAILs (`jig/dist/jig.html, site/dist/site.html`); with the `forget()` removed it passes and misses the fault. Both restored. The jig test also holds that a forgotten bundle is built again.

## Left

- Merging with the security fix: this lane's `scripts/serve.mjs` hunks are header line 1, the `serve()` doc comment and signature, the removed `let kit` line directly above `createServer(`, and the kit branch. The handler's first lines are unchanged.

- The registries are imported once per server, so a new component still needs a restart.
- The shard path of item 4 is covered by the Node test only; `--only` runs one page and no full check was run.
- Stale sentences, not this lane's files: `scripts/INDEX.md` ("once per server") and the two "Known gaps" bullets of `docs/STATE.md`.

## Checks

`npm run build` and `npm run check:static` exit 0, no FAIL or skip line; the derivation floor holds (2, 2, 2). The `stale` lines are published pages behind their source.
`node scripts/check.mjs --only tier` exits 0, no FAIL or skip line, in three engines (`tier` has no test file, so no suite test ran in it). The full check was not run.
