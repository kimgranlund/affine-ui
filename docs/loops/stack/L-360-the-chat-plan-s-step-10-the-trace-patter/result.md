# L-360: the trace pattern, ol.trace

Built: `kit/patterns/trace/` (css, manifest), the registry line, `kit/test/pattern-trace.test.js` and its line in `suite.js`.

## Picks (the user has not confirmed)
- The kit's check refuses a stylesheet that sets another component's public name ("the kit never declares one"), so the caret's trailing end, its turn and the panel's start are plain rules on `ui-disclosure`'s parts, not its `--disclosure-*` properties. `ui-disclosure` is unchanged. The caret goes to the end by `margin-inline: auto <inset>` (an auto margin beats the grid's `justify-self`); rotation 0deg closed (down), 180deg open (up); each rule outranks the component's own, rtl's too.
- A step with no detail is `<li><div data-part="row">`, the same height and ends as a summary, and it keeps the caret's room so every time lines up.
- Rows touch (no row gap): they are controls with a ground under the pointer.
- Done icon `--color-faint` (quiet), failed `--color-critical`, stopped `--color-muted`; time `--color-muted`. Thinking: the step's own rule, a `div.prose[data-tone="muted"]` gets `color: muted` (prose has no tone).
- The kit has no stepper: `avoid` names `ui-tabs` and `ui-disclosure`.
- The icon's `aria-label` carries the progress word; `aria-busy="true"` on the li is the author's.

## Open (outside the scope)
- `site/site.js` `registerIcons` needs the three weights of `lightbulb`, `check`, `warning-circle`, `stop-circle`, or the site's "loads every page clean" line is red for /patterns/trace in three engines. Or the example takes registered icons.

## Measurements (stack.mjs test L-360 --only pattern-trace,site,pages)
All pattern-trace tests pass in chromium, firefox and webkit (15 per engine plus the headless line); the one FAIL is the icon line above.

## Mutations (each removed in turn in a snapshot copy; red in chromium, firefox and webkit alike, count of failing tests)
caret auto margin 6; caret open turn 3; caret closed turn 3; panel start 3; ellipsis 3; row min-height 5; row alignment 3; done colour 3; failed colour 3; stopped colour 3; thinking colour 3; hidden root/step rule 1; no markers 1; row end padding 1; summary end padding 10; name flex 3; time white-space 3.
Equivalent, so the rule was dropped: `flex: none` on the time, the outcome and the icon (their minimum width is their content), the icon's explicit width/height, the hidden rule for inner parts. The hidden-row rule was green until a test hid the row; the test now does, but that mutation was not rerun.

## The site (orchestrator)

`site/site.js` registers Phosphor `lightbulb`, `check`, `warning-circle` and `stop-circle` in bold, regular and light, taken from @phosphor-icons/core 2.1.1 on jsDelivr, so the trace page draws its icons; the scope gained `site/site.js`.
