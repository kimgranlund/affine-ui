# L-026: result

Status: record.

Five notes from the review of L-022 to L-024, each shown red first. The probes and logs are in the session scratchpad's `L-026/` folder, which a reboot clears (Q20).

## 1. The heading's ring after a key

- **Measured first** (`fv.mjs`, the built site, before the fix). A script's `focus()` on the `tabindex="-1"` h1 matches `:focus-visible` differently in each engine:
  - Chromium: after Enter on a bar tab or an index row, yes; after a click, no.
  - Firefox: never, neither after Enter nor after a click. The brief's "all three after Enter" does not hold for Firefox; L-024's record already said so.
  - WebKit: after Enter, yes. After a click on a bar tab, yes. After a click on an index row, no.
- **So CSS alone could not meet the brief.** `:focus-visible` would have drawn no ring in Firefox after Enter, and a ring in WebKit after a click on a tab.
- **The fix, in two files.**
  - `site/site.css`: `main#page h1[tabindex="-1"]:focus-visible { outline: var(--focus-ring); }` and `:focus:not(:focus-visible) { outline: none; }`. Its comment is rewritten.
  - `site/site.js`: a capture `keydown` and `pointerdown` listener keep the last input. Both h1 focus calls (the router's, and the modal index's for the page already shown) pass it as `focus({ focusVisible })`. A bare-page probe (`fv2.mjs`) showed all three engines honour the option both ways, after a click and after Enter.
- **After the fix** (`fv.mjs`): all three engines match `:focus-visible` after Enter on a tab and on a row, drawing `solid 2px rgb(94, 143, 156)`, and none after a click on a tab or a row. WebKit's own guess after a click is overridden and asserted, where the brief said to record it as WebKit's own: no engine is an exception.
- **The line.** `scripts/site-check.mjs`, "after a navigation by Enter (a bar tab, an index row) the page's h1 has focus and draws the kit's focus ring (--focus-ring), and after a click none". It compares the outline's style, width and colour with a probe element whose outline is `var(--focus-ring)`. It drives a click and Enter on two tabs each, then Enter and a click on Components' first row link.
  - Red, before the CSS and script (run A), in all three engines:
    `Enter on Blocks (#/blocks): focus on the h1, its outline none 3px rgb(16, 17, 25); expected on, the kit's ring, solid 2px rgb(94, 143, 156)`, and the same for Stories and a row. The clicks passed.
  - After: passes in all three.
- `site/CLAUDE.md`'s line for `site.js` now says the h1 draws the kit's ring after a key and none after a pointer.

## 2. A beat a page in the two walks

- `siteBrowser` takes `beat` (default a no-op). The grid walk and the specimens' fit now evaluate one page a call and beat after each. `scripts/check.mjs` passes a beat that resets the stall clock and records where it was, which a stall FAIL then names ("the last progress …"). A beat prints nothing.
- **The summary lines are unchanged.** The two walks' three `pass` lines per engine are byte-identical between run A (before) and run C (after): `diff` printed nothing.
- **Red for the beat (run B).** The old `check.mjs` with `SITE_STALL_MS` lowered to 30s timed out in all three engines inside the fit walk:
  `FAIL  chromium: the site timed out: no line reported for 30s after "chromium: at 320, 380, 850 and 1340px the bar is one line …"`, the same for Firefox and WebKit.
- **After (run C).** The same 30s bound with beats: every site line passed in all three engines, EXIT 0. No phase of the site now runs 30s without a line or a beat.
- **The bound's own proof (run D), a temporary mutation.** Just before the h1 line, a promise that never resolves in Chromium and a throw outside a line in Firefox; WebKit left clean; the bound at 120s.
  ```
  time  chromium: the site's lines ended after 237.4s
  FAIL  chromium: the site timed out: no line reported for 120s after "chromium: site: Tune opens the built jig in an iframe …"
        … The chromium browser was closed and the other engines ran.
  time  firefox: the site's lines ended after 120.0s
  FAIL  firefox: the site failed: L-026 PROBE thrown outside a line
        … The firefox browser was closed and the other engines ran.
  time  webkit: the site's lines finished in 121.0s
  EXIT 1
  ```
  Restored from a copy. The mutation's marker is gone (`grep` counts 0), and `git diff` shows only this layer's edits.
- The stall comment in `check.mjs` and its FAIL message now name the beat. `site/CLAUDE.md` says the walks beat once a page.

## 3. The `time` lines

- The site's says "ended after …s" after a timeout or a throw, else "finished in …s".
  - Red for a timeout: run B, "finished in 76.1s" after one.
  - Red for a throw: the reviewer's `mut-combined.log`, where Firefox threw ("PROBE thrown outside a line") and printed `time  firefox: the site's lines finished in 120.6s`.
  - Run D shows "ended after" for both.
- The demo and the jig now print one: "the demo and the jig pages took …s", or "ended after …s" past their bound or on a throw. It is printed when the part runs (a full run, or `--only pages`). The "ended after" branch was not driven.
- `scripts/CLAUDE.md`'s Bounds line is corrected in place: the site's bound counts a walk beat, and the site's and the pages' `time` lines say "ended after". 69 words; the file stays at 59 non-blank lines.

## 4. The matrix's captions

- `expected()` gives each matrix specimen its caption, `<state>, <size>px` or `<size>px`, from `matrixOf`'s rows. The parts rule reads each figure's `figcaption` and holds a specimen that has an expected caption to it. Other pages' captions are still held by "is current" only.
- **Red, by mutation.** `site/pages.mjs:375` captions every state row "disabled", and the site is rebuilt.
  - Before the hold, the parts line passed.
  - After the hold it failed: `/stories/matrix: specimen 40 captioned "disabled, 10px", expected "checked, 10px"` and five more.
  - Restored from a copy; the restore was checked with `git diff --stat site/pages.mjs`.
- **Fixtures.** "a matrix caption naming another state" (`disabled, 14px` to `checked, 14px`) and "a matrix caption naming another size" (`disabled, 10px` to `disabled, 22px`). Before the hold the fixtures line failed with "got none" for both. After, it passes.

## 5. "Not shown"

- **Measured with the reviewer's `probe-matrix2.mjs`** on this tree, before the change. The same six states in all three engines, each on 6 of 6 of its control's specimens:
  - `ui-button` icon-start;
  - `ui-input` invalid and empty;
  - `ui-select` invalid and placeholder;
  - `ui-textarea` empty.
- **Both clauses of the sentence are true**, so it went in as given: "The example may already be in one: the button's has its icon at the start, the input's is empty."
- The label is now "No row of its own". The How paragraph named the table "Not shown", so that reference follows the rename. Nothing else in `site/` or `scripts/` named it.

## Picks (not confirmed by the user)

- `focus({ focusVisible })` from the last input, beyond the brief's CSS-only mechanism, so that the three engines agree. The heading's ring has no `outline-offset`.
- The sentence goes in the How paragraph (the table's part has none), after its first sentence, so that "one" reads as a state listed under No row of its own.
- The beat names where it was (page and width). A stall FAIL prints it.

## Found

- **The ring's reach.** It sits on the heading's box and touches the summary's first line below it (screenshots).
- **Every invalid specimen.** Every `ui-input` and `ui-select` specimen of the matrix is `:state(invalid)`, the base row included. Not changed.
- **`focusVisible` engine versions** were not looked up. An engine without the option ignores it and falls back to its own guess (Firefox: no ring after a key).
- **The site part's time is unchanged:** 119.0s, 122.2s and 121.0s in run E.
- **A third `stale` line**, the jig, alongside the site and the demo. Of the generated files, this layer's diff holds only `site/dist/site.html`, so the jig's and the demo's lines predate it.

## Screenshots

`shots.mjs`, in Chromium, Firefox and WebKit at 380 and 1280px, after Enter on Blocks and after a click on Tokens: twelve in all, four read.

- Chromium at 380px and Firefox at 1280px after Enter: the ring is drawn round "Blocks and shells" and not cut at the left edge.
- WebKit at 380px after Enter: the same.
- WebKit at 1280px after a click: no ring.

`shots2.mjs`, Chromium, `#/stories/matrix`:
- At 1280px the label "NO ROW OF ITS OWN" fits on one line in its two columns. The How paragraph's new sentence reads in place. The paragraph runs past the measure, as story prose does (a known gap).
- At 1024 and 380px the label is folded above its table on one line. The table scrolls in its body at 380px, as before.

A mouse click on the focused h1 itself, in three engines: after Enter it keeps the ring, since focus does not move; after a click on a tab it draws none.

## Not verified

- Real Safari, older engines and the option's support floor.
- Screen readers.
- The demo and jig's "ended after" branch.

## Check

The commands, after the last source edit:

1. `npm run build`: exit 0.
2. `node scripts/check.mjs --static`: exit 0, 398 passes, "all checks passed".
3. `node scripts/check.mjs --only site`: exit 0, 26 browser passes in each engine, 0 FAIL, 0 skip. The `time` lines: Chromium 119.0s, Firefox 122.2s, WebKit 121.0s.
4. `npm run check` (through the machine's gate lock): exit 0, "all checks passed", 0 FAIL, no `skip` line.

| Engine | Passes | The site's `time` line | The demo and the jig |
|---|---|---|---|
| Chromium | 2107 | finished in 119.0s | took 3.0s |
| Firefox | 2106 | finished in 122.2s | took 3.9s |
| WebKit | 2106 | finished in 121.1s | took 3.4s |

6718 `pass` lines in all. Three `stale` lines: the site (publish `e52d7ddea0e40654`), the demo (`668b39795537f95b`) and the jig (`811d4b02e050d155`).
