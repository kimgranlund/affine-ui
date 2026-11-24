# L-023: result

Status: record.

## Built

A story, `#/stories/matrix` ("Size by state", `site/stories/size-by-state.mjs`, last in `site/stories/registry.mjs`). A story rather than a States part on each sheet: one page puts every control side by side, and it needs no new CSS rule, since it is made only of the story, sheet, specimens and index patterns.

- **Which controls.** Every component manifest with `status: 'stable'` whose `kinds` hold `form-control`. Nothing else filters them. Today that is nine: button, input, select, number, textarea, slider, checkbox, switch and radio-group. `ui-radio` and `ui-option` fall out by kind.
- **Which states, by rule** (`stateMatrix` in `site/pages.mjs`).
  - A state is drawn when its entry says how a machine can set it: its `drive.attrs`, else the first `the <name> attribute` its `reach` names, where `<name>` is one of the component's boolean settings, set bare.
  - Today that gives `disabled` on all nine and `checked` on checkbox and switch: 11 state rows, plus 9 base rows.
  - Every other object state (23) is left out and listed in the "Not shown" table with its own `reach`.
- **Which markup.** The base row is the manifest's `example` with every such attribute taken off its root. Each state row is the base with that state's attributes set on the root. A child's attributes are never touched.
  - The checkbox's example is written `checked`, so its base row is unchecked.
- **Sizes.** Each row is shown at 10, 14 and 22px, so the page holds 60 live specimens. All of a control's rows are in one `div.specimens`, so each row after the first draws its own rule.
- **Ids.** Ids are suffixed `-m<row>s<size>` (`suffixIds`); `SUFFIX` in the check strips that form too. No example holds an id today.

## Check (`scripts/site-check.mjs`)

- **A second derivation.** `matrixOf()` derives the matrix again from the manifests with its own attribute editing, and `expected()` derives the page's specimens from it in part order, along with the `unshown` table's rows. `unshown` is in `HEADS` and `SPAN_TWIN`, and `/stories/matrix` is in `GRID_PAGES`.
- **Fixtures.** Each must fail:
  - one state's row of three removed from the page;
  - a `ui-icon` part added to the page by hand;
  - pages generated from a checkbox manifest with no `checked` state;
  - pages generated from a `ui-radio` manifest with `form-control` in its kinds.
- **Mutations, each red then restored.** The generator skipping `checked` failed the parts line. The generator's filter without `form-control` failed the tables and parts lines.
- **Validation and fit.** Every specimen passes validate through the existing line. The fit walk and the grid walk run on the page.
- **`swapIn`.** The fixtures' `swapIn` no longer throws when its page is gone. It leaves the file as it is, and the loop reports that as a fixture that changed nothing.

## Picks (not confirmed by the user)

- A story, not a part on each sheet. The slug is `matrix` and the title "Size by state".
- **The rule for "an attribute sets it".** The rule is `drive.attrs`, else a boolean setting named as "the X attribute" in `reach`.
  - Enum values (`variant`, `size`, `type`) are not rows: nothing in a manifest tells a look enum from a behaviour one (button `type`, input `type`).
  - States set by the element, by a person or by markup that is not an attribute (`icon-start` and `icon-end`) are left out.
- The base row takes the state attributes off the example, so the checkbox's base row is unchecked where its example is checked.
- A control with no state an attribute sets would be no part. None is today.
- **The sentences, all mine.**
  - Summary: "Each stable form control, its first example at 10, 14 and 22px text, as written less its states and then in each state an attribute sets."
  - Lede: "A row adds one attribute to the first example: the one a state's entry in the manifest names."
  - Paragraph: "A state the element sets from its value, or one a person reaches by a pointer or the keyboard, has no attribute, so it is listed under Not shown with how its manifest says it happens. Hover, press and focus need a pointer or the keyboard, and none of these manifests has an example held in one, so no row draws them." None of the nine has an `examples[].state`.
  - Part labels: "How" and "Not shown". The captions are `<size>px` and `<state>, <size>px`.
- **The table `unshown`.** Its columns are Component, State and How it happens. Its spans are 2 + 2 + 6 beside and 3 + 3 + 6 folded, and How it happens is prose.

## Found

- No stable manifest has `drive` on any state. Only menu-item, progress, menu and tab-panel do, and the catalog drops `drive` altogether. What would grow the matrix is `drive.attrs` on the stable manifests' states, for example `aria-invalid` or `required` with an empty value for `invalid`.
- At 400px the "Not shown" table is under the index pattern's least width and scrolls in its body, as every such table does.
- At 400px every specimen is on a line of its own. The rows read by their captions.
- The heavy fixture's 30 `ui-select` clones are stable form controls, so they add 30 parts to its matrix page.

## The site's 120s bound (blocks a green gate)

`--only site` with a timestamp on each line, measured per engine from its first line to the next engine's.

| Run | Chromium | Firefox | WebKit |
|---|---|---|---|
| Without the story (baseline, this tree) | about 117 s | about 120 s, passed | about 118 s |
| With the story, the page not in `GRID_PAGES` | about 118 s | timed out | about 120 s |
| With the story, the heavy clones marked experimental | about 118 s | timed out | about 119 s |

- **Per phase in Firefox**, the same in both runs:
  - page load: 7 s;
  - sideways at 380px: 13 s;
  - grid walk: 23 s;
  - fit walk: 38 s;
  - heavy fixture: 8 to 9 s;
  - the row-hover lines: 20 s.
- **What the timeout cut.** With the story, Firefox ran every line up to Tune and missed only the last, the Copy line. It is cumulative time, not a hang on this page.
- **The cause.** The site part was already at its bound before this layer, so any page added tips Firefox over. The bound is `SITE_BOUND_MS` in `scripts/check.mjs`, outside this layer's scope.
- **What I kept.** I put the matrix back in `GRID_PAGES` and left the heavy clones as they were, since neither changed the time measurably. Moving the matrix onto the component sheets would not help: it adds the same specimens, and the next page anyone adds fails the same way.
- **Options for the orchestrator:**
  - raise the bound;
  - split the site part in two;
  - make the fit walk cheaper (38 s, 96 pages at 4 widths).

## Screenshots

Taken in Chromium and read:

- **Whole pages** at 400, 820, 1280 and 2000px, in light and dark. The 400px ones are too small to read whole.
- **Viewports** at 2000px light and dark, 1280px dark (the head and the table), 820px light and dark, and 400px light and dark (the head, the specimens and the table).

The text sits on the column lines, and every caption names its state and size. At 2000px the How paragraph runs past the measure, as story prose does (a known gap). They are in the session's scratchpad (`L-023/`), which a reboot clears (Q20).
