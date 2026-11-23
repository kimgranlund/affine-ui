# test-split: result

**Built.** `kit/test/browser.test.js` (4,274 lines, 158 tests) is now 24 test files, `kit/test/harness.js` and the entry `kit/test/suite.js`. Tests were moved, none rewritten: a script cut the file at its top-level statements, sent each test to a file by its name's prefix, and put a helper in the one file that uses it (else in `harness.js`).

**Layout and why.** In `kit/test/`, not beside each component: a test mounts several components (a field with inputs, a select with options), `kit/components/` is a layer `check` scans for imports, and the page, its route and `index.html` already live in `kit/test/`. Files: `<component id>.test.js` for input, text (shared text base, `UITextElement`), select, switch, checkbox, radio-group, field, field-group, button, slider, number, join, icon, textarea; and templates, jsx, element, context, settled, tokens, fonts, geometry, popup, drive (trusted input). Tests of `ui-option`, `ui-radio`, `ui-card`, `ui-stack`, `ui-tier` live in their parent's file or none. There is no "token-block reach" file: the reach lines are `scripts/check.mjs` on a page of its own (route now `kit/test/suite.js`); the two tests that name tokens by component sit in `button` and `field`.
`harness.js` holds the stage, `test`, `eq`, `mount`, `drive`, every define import and the helpers two files share. `suite.js` lists the files in `FILES`, imports them one after another (a static import would run siblings side by side) and prints results. `?only=a,b` loads just those files.

**`--only`.** `node scripts/check.mjs --only a,b` (names: component ids or test files; unknown is exit 2): static sections, then per engine the named test files and the props, headless and reach lines of the named components. No demo, jig, media, GC. Last line: "PARTIAL RUN, NOT THE GATE ...", never "all checks passed".

**Proof.**
1. Full check: exit 0, 718 `pass` (static 90, Chromium 210, Firefox 209, WebKit 209), no FAIL or skip. Sorted `pass` diff against rx.txt: one line, `tokens/CLAUDE.md: 46 of 60 lines` became 48. That file is the same as on `main` (two lines added there after the baseline); this lane did not touch it.
2. A broken `eq` in `button.test.js`: full check exit 1 with the three engines' button line FAIL; `--only button` exit 1, same lines; `--only slider` exit 0 and "PARTIAL RUN". Restored.
3. Time: full check 89 s; `--only button` 12.6 s; `--only slider` 5.5 s (all engines together, static sections included; `check:static` alone is under 5 s).

**Docs mentions to fix (orchestrator).** `docs/STATE.md:167` (Next item 10: the split is done; add `--only`); `docs/decisions.md:32` (D24 names the file; history, may stay). `docs/loops/*/plan.md` and `probes/` name it as history; leave. Fixed here: `kit/CLAUDE.md` step 5, `.claude/agents/planner.md`, `scripts/CLAUDE.md`, comments in `parse.html`.

**Not covered.** No `check` line says every `*.test.js` is in `FILES` (it would add a `pass` line): a file left out drops its tests silently, and only the count and diff catch it. A new test file edits one line in `suite.js`, a possible merge conflict between lanes. Per-engine times were not measured apart. Helpers were placed by word match, so a generic name (`key`, `data`) may sit in `harness.js` though one file uses it.
