# The measuring behaviour: the plan

Status: record.

The planner's plan of 2026-12-08, as returned; the user's answers are in docs/decisions.md. Layer ids (M1 to M5) are the planner's; the queue assigns the real ones.

I'll read nothing further; here is the plan.

```
GOAL      One shared behaviour in kit/core decides a state from a box. Five pieces of hand-written observer code move onto it, in order: the list, the button, the composer, block-index's stage, and the popup's step width (which uses only its reader).
QUESTIONS four, below. Each has a default the layers are written to, so none blocks M1 if the user takes the defaults.
STEPS     M1 to M5
PARALLEL  M1 first, alone. Then M2, M4 and M5 together. M3 after M2.
RISKS     at the end
```

## The behaviour's contract (the header of `kit/core/fit.js`; the name is Q-A)

`fit(host, options) → cleanup`, mounted with `this.use(fit, options)` the way `roving` is. It also exports `lengths(el)`, the reader on its own.

- **What it measures.** `read(drawn)` reads layout and writes nothing. It returns a verdict, or `undefined`, which means "no verdict; the state stays". `write(verdict)` writes the states, each only where it differs. `lengths(el)` gives the border box, the inside, the paddings and the borders as fractional CSS pixels from `getComputedStyle`. It gives `null` for an element with no box, or where a length is `auto` (an inline box). Rule for callers: compare lengths from `lengths()` with each other, or scroll metrics with client metrics. Never compare a viewport rect with either. This is the space L-216 settled on.
- **No verdict without a box.** With `box = true` (the default), `read` is not called while `host.checkVisibility()` is false: `display: none` on the host or an ancestor, a closed dialog, popover or details, a `content-visibility: hidden` ancestor, or not in a document. The states stay as they are. A zero-size box counts as a box, so the q5 `visibility` route and Firefox's zero inside height at zoom .5 get verdicts. With `box: false`, `read` is called with `drawn = false` too. This is for a decision made from the tree and computed styles alone (the button's ends). Such a caller returns `undefined` for any part that needs a box.
- **When it refits.**
  - At once: at mount, on a mutation of the host (in that delivery), and when a signal read in `when()` changes (in the effect flush). `mutations` defaults to `childList`, `characterData` and `subtree`, plus the `hidden`, `style` and `class` attributes; `null` turns it off.
  - In the next frame, or on a task while the document is hidden: when the host or an element from `observe()` changes size (`observe()` is read again after each childList change), when an observed child crosses the host (`inline: true` adds an IntersectionObserver rooted on the host, for inline children), and when `document.fonts` fires `loadingdone`.
  - Triggers inside one frame make one fit. A newer trigger replaces a fit that is still waiting.
- **No oscillation.** `read` must not depend on the state `write` sets. If it would, `neutral()` (sync or a promise) first puts the element in the state the read must see, as the composer's put-back does. With `neutral`, `write` follows every read and there is no second read.
  - Without `neutral`, a verdict that differs from the last is read a second time at once, after the write.
  - If the second read gives the earlier verdict back, the earlier verdict is written back and kept until a trigger the fit did not cause. If it gives a third verdict, that one stands. So a fit writes at most twice, and it uses no number.
  - The fit's own writes are not triggers: it takes back their mutation records. Records the page had pending when the fit wrote are not dropped; they cause a refit.
- **`settled`.** From a trigger to the end of its fit, the host's `settled` waits (`host.hold()`, only on a connected UIElement).
  - Not covered: a size change the browser has not delivered yet; a host with no box (nothing is pending, so `settled` never hangs); anything after disconnect.
  - It never awaits `host.settled` itself, so L-220's cycle refusal is never reached.
  - A plain host (not a UIElement) is fitted but nothing is held.
- **Cleanup.** It disconnects every observer, cancels the pending frame, releases the hold and writes nothing.

## What moves, and what stays

**Moves**, in this order (code that re-decides, on observers, a state CSS feeds back into layout):
1. `ui-list`'s `overflow`, `at-start` and `at-end` states. It is the first consumer, because `fit.js` ships only if a shipped file imports it (the package ceiling's `CORE_PUBLIC` rule).
2. `ui-button`'s `icon-start`, `icon-end` and `icon-only` marks.
3. The composer's `compact` fit.
4. block-index's `staged` state.
5. `stepWidth` in `popup.js`, which takes only `lengths()`. It writes a viewport-rect width back into a CSS length on the same popup, so under an ancestor's `zoom` the zoom is applied twice.

**Stays**, and why:
- **Placement and reveal against the viewport, where viewport space is correct.** This covers `shared.js` `place`, tooltip, hover card, menu, context menu, nav menu, trigger, `dialog.js`, the scroll-reveal maths in listbox, select, combobox, tree, grid and tabs, block-index's `#fit`, the splitter and the slider. Several add `clientTop` to a rect, which is off by a border's width under a scale. They act on an event and set no state, so this is noted, not moved.
- **The select's IntersectionObserver.** It is a dismissal, not a fitted state. `select.js` stays out of this goal, so K2's two sentences stay in L-220.
- **The carousel's ResizeObserver.** It sets a scroll position, not a state.
- **`lens.js`.** It is paint (D82) and runs in Chromium only.
- **`roving`'s drawn root.** It is already right through `checkVisibility()`, and 15 components ride on it.
- **The textarea.** It grows by CSS; its script only hit-tests a press.
- **`specimens.js`.** It is not an element (no `use`, no `hold`). It already measures in a neutral state (it clears every mark, then reads), it re-measures when its box returns, its `SLACK = 1` is a decided allowance (L-073), and no review found a fault. It could later take `fit()` as a plain host.

## Questions for the user (to register in the Open decisions register)

- **Q-A, the name.** "Measure" already names the text measure (`--shell-measure`), and `fitSpecimens` and both `#fit()` methods say "fit". (a) `fit.js`, exporting `fit` and `lengths` (default). (b) `size.js`, exporting `sized`. (c) The user's own name. The file ships under `./core/*`, so the name is public.
- **Q-B, how far `settled` reaches.** D126 left `settled`'s timing alone; this goal asks it to cover a fit. (a) Covered from when the fit is told of a change (its observers' delivery, a signal, mount) to the verdict; a size change not yet delivered is not covered (default). (b) Also hold one frame after every mutation in the host, so `await el.settled` after a text write waits a frame even when nothing resizes.
- **Q-C, hysteresis.** (a) None: decide in a canonical state, plus the second read (default; no new number). (b) A band per decision, a new input: `0·F + 0.5` (0.5, 0.5, 0.5px at 10, 14, 22) or `F / 8` (1.25, 1.75, 2.75px).
- **Q-D, rounding allowances.** These are rounding, so asked, not picked: the composer's `+ 0.5`, the button's `<= 1` and `< 0.5`, the list's `0.5`, specimens' `SLACK = 1`. (a) Each stays with its caller as it is (default). (b) One named allowance in `fit.js` that all of them read.

## The layers

**M1: the behaviour, with `ui-list` as its first consumer**
- **Folder:** `kit/`
- **Scope:**
  - `kit/core/fit.js` (new), `kit/test/fit.test.js` (new), `kit/test/suite.js` (FILES)
  - `kit/components/list/list.js`, `kit/components/list/list.manifest.ts`, `kit/test/list.test.js`
  - `kit/CLAUDE.md`: add `fit.js` to the existing core line. On the Timing line, "or other observers" becomes "or an observer no hold covers (`core/fit.js` holds its fits)". The line has 62 words, so it stays under 70. No new line.
- **Contract:**
  - `fit.js` takes the header above.
  - The list mounts `fit(this, { observe: children, when: orientation and a scroll signal, read: overflow, at-start and at-end from scroll and client metrics, write: states and tabindex })`. Its own `ResizeObserver` and `MutationObserver` go. Its scroll listener and key handler bump the scroll signal.
  - In the manifest, the sentence on states changes to: kept by `core/fit.js`, kept while the list has no box, refitted when a child's text changes in place, and `settled` covers a pending fit.
- **Proof:**
  - `fit.test.js` uses a test element with a deliberately naive `read`. Each fixture is red under the mutation that removes its guard, engines named:
    - **No box:** the six q5 late-show routes (popover, details, `content-visibility`, scale-in, reparent, `visibility`), plus a closed dialog and a `hidden` parent. While hidden, `read` is never called and the state stays; on show there is one read and the right state. Mutation: drop the box guard (three engines).
    - **One space:** a 10px host swept from 12em to 14em in quarters is monotone. Mutation: `lengths()` on `offsetWidth` (three engines). Scale .8 and zoom .75 and 1.5 equal an unzoomed twin. Mutation: a rect-based `lengths()` (scale in three engines, zoom in Chromium and WebKit).
    - **No flip:** a bistable fixture, whose state widens it past its own threshold. After a text write in place, `append(' ')` and a class toggle (the q3c, q3d and q3e shapes), there are at most two writes per trigger and no change over six frames. Mutation: drop the second read (three engines).
    - **Triggers:** each of the following refits, and each is red when its trigger is removed: a host resize; another observed element's resize; a childList change; text written in place in a nested inline span (q1's shape); a `class`, `style` or `hidden` change on a child; a `when` signal; a dispatched `loadingdone`.
    - **`settled`:** after mount, and after one frame plus `await el.settled` following a container resize, the verdict is written. Mutation: drop the hold. A host removed while its frame is pending raises no page error.
    - **Writes:** a fit whose `write` changes the host's subtree reads at most twice. A page write during an async `neutral` is not swallowed.
  - `list.test.js`: red before in three engines, green after:
    - An inline span child whose text grows in place makes the list overflow and a Tab stop.
    - An overflowing list put in a `hidden` parent keeps `overflow` and its tabindex, and is right again on show.
    - The existing list tests and the keymap rows stay green.
  - `node scripts/check.mjs --only fit,list`, then `npm run check:static` (the package lines: `fit.js` ships through `list.js`).
- **After:** L-218 (`kit/CLAUDE.md`). Imports `signals.js` but does not edit it, so it may run while L-217, L-219 and L-220 are active.

**M2: the button's marks on the behaviour**
- **Folder:** `kit/`
- **Scope:** `kit/components/button/button.js`, `kit/components/button/button.manifest.ts` (the timing sentence in `behaviour` ~124), `kit/test/button.test.js`
- **Contract:**
  - `mark()` becomes `fit(this, { box: false, inline: true, observe: element children but the submit part, read: L-216's row (the pin's test returns the kept state when !drawn), write: the three states })`. Its three observers and its `requestAnimationFrame` go.
  - The header and the manifest say: it marks at once on a change of its children, and in the next frame on a resize or a crossing; `settled` covers that frame.
- **Proof:**
  - Red before, three engines: after an ancestor's class hides the label, one frame and then `await btn.settled` reads `icon-only`. Today the mark sits in a frame `settled` does not cover.
  - Held: the q3c label write (`firstChild.data = 'Label!'`) under WebKit root zoom .75 at sm 22px gives no change over six frames, beside L-216's `append` and class-toggle sweeps.
  - All existing button tests green (614 at L-216).
  - Mutation: `box: true` makes L-215's frame-by-frame late-show test red.
  - `--only button,button-theme-inputs,join,geometry,block-composer`, then `--static`.
- **After:** M1, and L-216 committed.

**M3: the composer's fit on the behaviour**
- **Folder:** `kit/`
- **Scope:** `kit/blocks/composer/` (js, manifest), `kit/test/block-composer.test.js`
- **Contract:**
  - `fit(this, { mutations: null, observe: bar, its buttons and the model button, when: a signal #syncModel bumps after it adopts the page's label, neutral: #show then await the model button's settled, read: L-216's room against the height, write: #drop or nothing })`.
  - Watching the model button is now safe, because the refit that follows its own drop reads the same verdict.
  - The block's own `MutationObserver` stays for adopting the page's label only.
  - The manifest's `compact` and behaviour sentences: refitted when the model button's own width changes, and `settled` covers the fit.
- **Proof:**
  - Red before, three engines: a page class adds `letter-spacing` on the model button at 22px/22em, and the button drops (today nothing refits it). One frame after narrowing the container, `await bc.settled` reads `compact`.
  - Held: q5's six routes against a twin shown from the start; q1's in-place writes; all of L-214 to L-216's tests.
  - `--only block-composer,button`, then `--static`.
- **After:** M2 and L-216.

**M4: block-index's stage on the behaviour**
- **Folder:** `kit/`
- **Scope:** `kit/blocks/index/` (js, manifest), `kit/test/block-index.test.js`
- **Contract:**
  - `staged` is read from the stage's `lengths()` width, with no verdict while the block has no box.
  - The behaviour carries `#fit()` in `write`; its own rect maths stays, since it is viewport placement.
  - The manifest's sentence (~96): "read from the stage's computed width; kept while the block has no box".
- **Proof:**
  - Red before, three engines: with a staged preview open, a hide and show of the container writes no `popover` on the preview and keeps the row open on the stage.
  - The existing tests and the site's index lines stay green.
  - `--only block-index,pattern-index,pattern-preview`, then `--static`.
- **After:** M1.

**M5: the step width in one space**
- **Folder:** `kit/`
- **Scope:** `kit/core/popup.js`, `kit/test/popup.test.js`
- **Contract:** `stepWidth` reads the max-content width through `lengths()` (computed), not `getBoundingClientRect()`. The header says it is in the popup's own CSS pixels.
- **Proof:**
  - A `ui-select` and a `ui-menu` inside a `zoom: 1.5` ancestor get the same `--popup-content` as an unzoomed twin. Red before in each engine whose rect includes the zoom; the result names them.
  - If no engine is red, the layer ends at the test and changes nothing.
  - `--only popup,select,menu,combobox,popover`, then `--static`.
- **After:** M1.

## Parallel

- M1 alone, once L-218 is in.
- Then M2, M4 and M5 together: their scopes are disjoint, and none touches `element.js`, `signals.js` or `select.js`, so they do not overlap with L-217, L-219, L-220 or L-221 either.
- M3 after M2. The files do not overlap, but its `neutral` waits on the button's new timing, and its tests read the button's states.

## Risks

- **The second read can hide a real fault.** Where the button's read still depended on its state under some zoom, the second read keeps the earlier state: stable, but possibly the wrong width. A reviewer's zoom sweep should still compare widths with a plain twin, not only "no flip".
- **`checkVisibility()` and late shows.** No `ResizeObserver` delivery has been confirmed when a `content-visibility: hidden` ancestor becomes visible (L-215 passed it without a separate test). M1's q5 fixtures are the proof.
- **The composer's `neutral` and an undefined model button.** It awaits the model button's `settled`; on an undefined button that is `undefined`, so the read happens before the marks. The read already returns early without a caret icon state; the builder must keep that guard.
- **Timing.** Moving to frame fits under a hold makes some `await settled` calls a frame later. A test that asserted the state before that frame would change; none is known.
- **Known gaps in `docs/STATE.md` this touches:**
  - "`settled` … does not wait for the select's IntersectionObserver": unchanged; the select stays out.
  - The "Observers in tests" line in `kit/CLAUDE.md`.
  - The two learnings the reviews of L-215 and L-216 left for `kit/CLAUDE.md`. Once M1 to M3 hold, a check holds them, so they need not be written.
  - "Firefox under zoom (old, the kit's geometry)": not fixed here.
  - The block-index stage's recorded gaps.
  - The `clientTop`-plus-rect sums in the reveal code stay, recorded.

The probes the reviewers ran, which M1 to M3 turn into fixtures, are in `/private/tmp/claude-501/-Users-kimba-Projects-affine-ui/5cac1aa8-49de-451c-b3fb-4f891249116d/scratchpad/r215/probe/` (`q1.mjs`, `q3c.mjs` to `q3e.mjs`, `q5.mjs`). The code the plan rests on is `/Users/kimba/Projects/affine-ui/kit/components/button/button.js` and `/Users/kimba/Projects/affine-ui/kit/blocks/composer/composer.js` as left by L-216.
