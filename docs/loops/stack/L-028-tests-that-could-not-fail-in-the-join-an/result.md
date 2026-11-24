# L-028: result

Status: record.

Tests that could not fail in the join and roving, the avoids parity left, and the suite's real timers. No component's public behaviour changed: the only source edits outside `kit/test/` are six manifests' `avoid` entries and a static line in `scripts/check.mjs`. Every mutation below was run with `node scripts/check.mjs --only <name>` (three engines), the file copied to the session's scratchpad first and copied back after, `cmp` byte-identical (Q20: the scratchpad does not outlive a reboot).

## A. Tests a reviewer could not make fail

### 1. Each entry of the join's undrawn set

- **Why the old cases could not fail.** A child between two drawn ones changes neither end: the first still has a drawn sibling after it, the last one before it. So the template between in the L-027 test could leave the set with every test green. Only an end shows an entry.
- **Test.** "ui-join: each kind of undrawn child, first and last, is never an end: style, template, script, link, meta, datalist, [hidden], [data-kit-live], [popover], dialog" (`kit/test/join.test.js`). Ten joins, one for each entry. Each puts its undrawn child first and last around an input and a button, and asserts the input is `LEFT` and the button `RIGHT`. The elements are `<style>`, `<template>`, `<script type="text/plain">`, `<link rel="help">`, `<meta>`, `<datalist>`, `<span hidden>`, `<div data-kit-live="polite">`, `<div popover>` and a closed `<dialog>`. A first assertion holds that each join has its four children, so the parser kept `link` and `meta` in place.
- **Red, then green.** Each entry was dropped alone from all 13 lists in `join.css`: ten runs. Each run was red in Chromium, Firefox and WebKit on the new test, with that entry's join in the wrong place.
  - Dropping style, script, datalist or `[popover]` also turned the L-027 test red. That includes datalist, which L-027 had not run red.
  - Dropping `[hidden]` also turned the hidden first, last and middle tests red.
  - Green with the set whole.

### 2. The hidden button between

- **Kept, and made to bite.** The old assertion (the input and the visible button are `LEFT` and `RIGHT`) cannot fail, for the reason in 1. It stays, with a comment saying so.
- **New assertion.** The hidden child takes nothing of the join, and `join.css`'s header says so: `--radius-start` and `--radius-end` computed empty, and its right border kept, 1.
- **Red, then green.** With `[hidden]` dropped it is red in three engines: `expected ["","",1], got ["0px","0px",0]`. Green with it.

### 3. The roving ResizeObserver's guards

- **Test.** "roving: a resize of a drawn root whose stop can take focus, or root losing its box, re-walks no item; root gaining one with an undrawn stop does" (`kit/test/roving.test.js`). The fixture is a listbox whose first item is `display: none`. The test counts the calls of `items()`, which the tab-stop effect reads once a run. Two frames pass after the mount before counting, and after each step. It has four phases:
  - The wrapper narrows from 300 to 200px, with the stop on a focusable item: 0 walks.
  - The box around root is hidden (outside root, so no mutation is seen): 0 walks.
  - A class write on root re-runs the effect undrawn, and the first enabled item takes the stop.
  - The box is shown again: at least one walk, and the stop moves to Item 1. This is the positive control.
- **Red, then green**, each mutation of `kit/core/roving.js` alone, red in three engines:
  - Condition replaced by `true`: `root resized, its stop can take focus: no item walked: expected [200,0], got [200,2]`.
  - `!focusable(held)` dropped: the same line, `got [200,2]`.
  - `root.checkVisibility()` dropped: `root lost its box: no item walked: expected [false,0], got [false,2]`.
  - Green with the guard as it was. Roving's code is unchanged.

## B. The avoids parity left

Every choice in `kit/choices.ts` is now named by an `avoid`. The five that were not are named now, and `ui-otp` gained its own. Each `avoid` sits between `use` and `status`. The site prints each on its component's page, under Use, as "Not when …: use …. …".

### Sentences, not confirmed

Drafts the user may change.

1. `ui-disclosure` (choice `sections`)
   - when: "Several sections of one page, opened one at a time: questions and answers, settings grouped by topic"
   - instead: `ui-accordion`
   - why: "Each disclosure opens and closes on its own and closes no other; an accordion holds several and keeps one open at a time."
2. `ui-carousel` (choice `one-at-a-time`)
   - when: "Views of one subject, each named, that the person switches between often"
   - instead: `ui-tabs`
   - why: "Its picker is a row of dots that show no names, so the person cannot see which view a dot opens."
3. `ui-hover-card` (choice `over-the-page`)
   - when: "The person must press something in it, or it is the only way to what it holds"
   - instead: `ui-popover`
   - why: "A hover card opens while its trigger is pointed at or has focus, and closes when both are left; a touch screen has no hover."
4. `ui-grid` (choice `rows`)
   - when: "The person only reads the rows and columns, and no cell holds a control"
   - instead: `a native <table class="table">`
   - why: "A grid makes the table one Tab stop that the arrow keys move cell by cell: a table that is only read needs neither."
5. `ui-calendar` (choice `date`)
   - when: "The date is one value of a form"
   - instead: `ui-date-picker`
   - why: "A calendar holds no form value, so nothing is submitted, and the person cannot type the date."
6. `ui-otp` (choice `number`)
   - when: "An identifier made of digits: a phone number, a card number, an account number"
   - instead: `ui-input`
   - why: "It shows a fixed number of slots, one a character, and typing stops at the last: an identifier's length varies, and a longer one is cut off."

### The static line

- **What it checks.** "kit/choices.ts: every choice is named by the avoid of a manifest that has an option in it" (`scripts/check.mjs`, after the choices line). An avoid names a choice by the schema line's rule:
  - its `instead` is the `use` of one of the choice's options;
  - the choice has an option for the manifest's own tag;
  - the `instead` is not that tag.
- **Exceptions.** `UNNAMED_CHOICES` takes a choice left out on purpose, with its reason. It is empty: no choice was left out.
- **Fixtures.** "…the every-choice-named line catches each fault in its fixtures (6 fixtures)". Six cases are each expected to leave a fixture choice unnamed or named:
  - a choice no avoid of the kit names;
  - an avoid whose `instead` is in the choice, on a tag with no option in it;
  - an avoid whose `instead` is its own tag;
  - an avoid whose `instead` is in another choice only;
  - an avoid that names it;
  - an exception.
- **Broken once on real data.** With the calendar's avoid removed, `check --static` printed `FAIL … no avoid names date: …`. The site line failed too, since the built page still had the sentence. Restored, byte-identical. The first fixture read the real choices and failed alongside, so it now uses the fixture choice alone.

## C. The suite's real timers

- **Shortened**, where the duration is already an option or a property:
  - **`typeahead` tests (`timeout` option).**
    - "focus leaving root clears the string…" uses a 250 ms string and waits 350, where it used the 500 default and waited 600. The 250 ms is far longer than a key's round trip, so only the blur can clear "b" before "l". With `forget()` removed from the focusout listener it is red in three engines: `expected "Apple", got "Blueberry"`.
    - "a key from a nested list…" gives both lists `timeout: 250` and waits 350 twice, where it waited 600. Its assertions are about which list takes a key, not about time.
  - **`block-index` tests (`delay` property).**
    - "where the preview would fold…" and "after Escape, the pointer resting on the same row…" mount with `delay="60"` and wait 150, where they waited 250 or 300 with the 150 default.
    - Each was rerun red in three engines against its guard in `kit/blocks/index/block-index.js` (mutated and restored, byte-identical; that file is outside this layer's scope and is unchanged):
      - `row !== this.#quiet` dropped: "moving within the row after Escape opens nothing … got [true,true,"bi-r-switch",…]";
      - the fold close in `#hover` disabled: "hover on a row with no room beside it opens nothing … got [true,true,"bi-r-select",…]".
- **Left, and why.** Each has no duration a test can set without new public surface, or the duration is what the test proves.
  - "typeahead: the 500 ms default" proves the default itself.
  - `ui-select`'s typeahead (`TYPEAHEAD = 500`, a module constant) waits 560 ms once.
  - Its pointer-rest test waits about 3 s in all (400 and 600 ms steps). Those wait for WebKit's late pointer move after a scroll, not for a component timer.
  - `ui-tree` waits 600 ms four times between strings and `ui-listbox` twice. Both mount `typeahead` with no `timeout`.
  - The carousel's `CAP` and `QUIET`.
  - The toast tests already use short timeouts (60 and 120 ms).
  - `block-index`'s mouse-crossing tests. Their delay must outlast a pointer's travel across a row, so a short one would make them fail, not pass falsely.
  - The 300 ms waits in "a press cancels a pending hover open". The press must land inside the delay.
  - The tree and listbox waits could become a blur and refocus, which clears the string at once. That is a different path, so it was left.
- **Time**, from the `time` lines of `npm run check`.

  | Engine | Before (baseline at 229139d, this session) | After |
  |---|---|---|
  | Chromium | 89.0s | 87.8s |
  | Firefox | 93.8s | 92.7s |
  | WebKit | 72.4s | 71.0s |

  The saving is 1.1 to 1.4 s an engine, about what the shortened waits add up to, and within run-to-run noise. Both runs went through the machine's gate lock, with other work possibly running; `docs/STATE.md`'s 55 s an engine is from a quieter run.

## Check

After the last source edit: `npm run build`, `node scripts/check.mjs --static` (400 passes, 0 FAIL, 0 skip) and `npm run check` (exit 0; 6,750 passes, Chromium 2,117, Firefox 2,116, WebKit 2,116; 0 FAIL, 0 skip). The baseline at 229139d, taken this session before any edit, was 6,742 (2,115, 2,114, 2,114). The 8 more are the two new static lines and the two new tests in three engines. The only other lines are three `stale` ones for the site (now `2480a8faff480520`, since its component pages carry the new avoids), the demo and the jig, which were stale before this layer too.

## Picks (not confirmed)

- Each of the six sentences above, and which manifest carries each avoid:
  - `ui-disclosure`, not `ui-tabs`, for `sections`;
  - `ui-hover-card`, not `ui-popover` toward the dialog, for `over-the-page`.
- The new line's name and message, and `UNNAMED_CHOICES` as its exception list.
- The hidden-between assertion reads computed custom properties: the join's contract that "none of this is set on it", not a drawn difference.
- 250 ms, 60 ms and their waits, each at least twice the duration.

## Sentences elsewhere now false (for the orchestrator)

1. `docs/STATE.md`, "The manifest schema (D30)": "`sections`, `one-at-a-time`, `over-the-page`, `rows` and `date` are named by no `avoid` yet." Every choice is now named, and `check` fails on one that is not.
2. `docs/STATE.md`, Next item 8: "an `avoid` naming `sections`, …; `ui-otp`'s own `avoid` to `ui-input`; the suite's cost …". Done, except the timers recorded above.
3. `docs/STATE.md`, Q16: "`ui-otp` … it has no `avoid` entry". It now has one.
4. `docs/STATE.md`, "`npm run check`": "`npm run check:static` on this tree: 399 passes". It is 400 now, with two new lines.
5. `scripts/CLAUDE.md`, item 3: "`kit/choices.ts` agrees with each `avoid`". Now also "every choice is named by an avoid" (not false, incomplete).

## Found, not changed

- The join undrawn set's test cannot see a child hidden by a class, as before.
- `ui-tree` and `ui-listbox` take no typeahead timeout, so their tests wait the full 500 ms. A blur would clear the string faster, but that is a different path.
- `ui-carousel`'s picker names its picks from each slide's `aria-label` for assistive technology, but nothing shows on screen. The avoid rests on that.

## Not verified

- Screen readers, real Safari, touch.
- The new avoid sentences on the site were read as text in the built page's derivation (the site line), not looked at on screen.
