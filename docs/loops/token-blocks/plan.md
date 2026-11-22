# token-blocks: the plan

The planner's plan of 2026-11-22, from `main` at 187d255, as returned. The user was offline: QUESTIONS is none and every pick is listed under "Picked, not confirmed".

GOAL      Every component stylesheet opens with a marked token block. The block reads each public `--<id>-…` name, which the kit never declares, into a private `--_<id>-…` name over a semantic token and a fallback. Every variant, state and structural literal gets a token of its own. The manifest's `properties` lists exactly the block's public names, and `check` enforces it. With nothing overridden, every component paints as it does at 187d255.

QUESTIONS none

**What a page observes after the goal**

- **A public name on the tag or inline** (`ui-button { --button-bg: X }`, `style="--button-bg: X"`) still restyles the base state, so the demo's "Headless kit" card renders as before. It no longer overrides a variant or a state: a primary or pressed button keeps its own colour. To restyle those, set `--button-primary-bg` or `--button-pressed-bg`.
- **A public name on an ancestor now reaches the components inside.** `.toolbar { --button-bg: gold }` reaches every default `ui-button` under it, including a small button inside a `ui-input` there.
- **Nested elements of the same tag now inherit.** `<ui-stack style="--stack-gap: 0">` also zeroes the gap of the stacks inside it, and card in card does the same. Before, each tag re-declared its own value.
- **A page's state rule that sets the base name stops working.** `ui-switch:state(checked) { --switch-track-bg: red }` no longer turns a checked track red; `--switch-checked-track-bg` does.
- **`--field-label-column` set on an ancestor now reaches a field.** It used to be 120, now 50: `kit/test/browser.test.js:2005` flips in S9.
- **Reading a public name now returns empty.** `getComputedStyle(el).getPropertyValue('--button-bg')` is `''` unless the page set it. Nothing in the repo reads one.
- **The icons in a small button** no longer receive `--slot` or `--icon-*`. The button styles their box and glyph itself.

**Rendering proofs used throughout**

- **`paint`** is `node docs/loops/token-blocks/paint.mjs [ids…] [--pages]` (built in S1). It renders 187d255 and the work tree side by side in Chromium, Firefox and WebKit and compares every computed longhand and box exactly. It must report 0 differences, except where a step says otherwise.
- **The existing lines stay green with their counts unchanged:**
  - "`ui-<id>` without the tokens lays out as with them at 16px";
  - the geometry tests at 10, 14 and 22px;
  - the demo and jig lines.

Counts at the base: 67 static checks, Chromium 204, Firefox 203, WebKit 203 (677 in all).

```
STEPS
```

**S1. The rendering harness**

- **Folder:** `kit/` (`kit/test`), plus one script under `docs/loops/`.
- **Files:** new `kit/test/cases.js`; new `docs/loops/token-blocks/paint.mjs`.
- **Contract:** none (no manifest changes).
- **`kit/test/cases.js`** is a page module that exports three functions:
  - `cases(manifest)`: every enum value and boolean on the root, as the headless line sets them, crossed with each applicable state. It holds no cross product beyond that.
  - `apply(case, root, { drive })`: puts the root in its state. The drivers are below.
  - `snapshot(host)`: every element under the host, with its `::before` and `::after`. For each it records the box relative to the host and every longhand from `getComputedStyle`, custom properties excluded.
  - It also registers a stand-in path for every icon name used in a manifest `example`, so glyphs exist with `setIconSource(null)`.
- **The drivers** use keys, not the mouse, because of the WebKit screen-lock gap:
  - `aria-pressed="true"` for the button;
  - `user-invalid`: the root goes in a `<form>`, `required` is set and the value cleared, then `requestSubmit()`, with `invalid` cancelled;
  - `invalid` for the field;
  - `open` for the select;
  - `active` and `selected`: the option inside a select, opened, then ArrowDown;
  - `focus-visible`: Tab from a `tabindex=0` span placed before the host.
- **`paint.mjs`:**
  1. Extracts 187d255 with `git archive` into a scratch directory.
  2. Serves `/base/` from the extract and `/head/` from the work tree, from one node:http server. It answers icon and font requests itself.
  3. For every registry component and every case, renders the same frame in both trees and compares them. The frames are: tokens at F = 10, 14, 16 and 22; a Brand tier at 14; dark scheme at 14; reduced motion at 14; and no tokens at 16.
  4. Prints one `pass`/`FAIL` line per engine and component, with the first 6 differences. Exits 1 on any difference or on a driver that did not produce its state.
  5. With `--pages`, it also compares `demo/` (its "Recent builds" section removed in both trees) and `jig/dist/jig.html`.
- **Proof:**
  - On S1's tree, `paint --pages` gives 0 differences, 18 components, 3 engines.
  - Break it once, then restore each:
    - `opacity: 0.46` in `button.css` goes red on the disabled cases only;
    - swapping the `[variant="primary"]` and `[aria-pressed="true"]` rules goes red on primary+pressed only;
    - removing the user-invalid driver gives a driver FAIL for input, number, textarea and select.
  - `npm run check` keeps 677.
- **Depends on:** none.

**S2. The static token-block lines**

- **Folder:** `scripts/`
- **Files:** `scripts/check.mjs`, `scripts/CLAUDE.md`.
- **Contract:** none.
- **Which rules apply:**
  - A stylesheet whose raw text (before comments are stripped) contains `/* tokens */` is converted. It gets the new line, `kit/<id>: the token block is first, holds only tokens, and matches the manifest`, in place of `propertyProblems`.
  - Unmarked stylesheets keep today's rules.
  - `kit/<id>: the manifest matches …` keeps its tag, define, tokens, colours and px problems.
- **The new line's problems:**
  - **(a) First.** Only comments and whitespace come before `@layer kit {`. Its first text is `/* tokens */`, followed directly by a rule whose selector is exactly the tag.
  - **(b) One per line, tokens only.** Each body line, parsed with `varCalls`, is `--_<id>-<role>: var(--<id>-<role>, <default>);` with the same `<role>`. There is no comment, no other property and no line break inside a default.
  - **(c) Public names.** No public name is a token name, and no rule in any `kit/components/**/*.css` declares a public name of any component.
  - **(d) Private names.** `--_<id>-` names are declared only in the block. The `longer`-id exclusion covers private names too (`--_field-` against `--_field-group-`).
  - **(e) What styling rules read.** Every rule but the block, in the component's own files and its base's, reads only `--_<id>-` names declared in the block, or the channels `--pn`, `--rows`, `--popup-x`, `--popup-y`, `--popup-width`, `--popup-space`, `--radius-start`, `--radius-end`, `--tw`, `--th`, `--at`.
  - **(f) What styling rules declare.** No custom property, except `--radius-start` and `--radius-end` in `join.css`, and `--tw`, `--th` and `--at` on slider's bare tag.
  - **(g) Defaults.** A token read carries today's fallback (constant default, colour note, focus ring). Other `var()`s name a private name of the block or a channel. An `em` appears only in a block line.
  - **(h) Look literals.** In the component's own file, these properties hold a private name or channel `var()`, or are exactly `inherit`, `currentColor`, `none` or `0`: `color`, `background`, `background-color`, `border-color`, `outline`, `outline-offset`, `opacity`, `font-weight`, `font-size`, `font-family`, `line-height`, `letter-spacing`, `text-transform`, `border-radius`.
  - **(i) Base files.** `text.css` and `toggle.css` declare no custom property and read no `var()`.
  - **(j) The manifest.** The `properties` names, in order, equal the block's public names, and each default (whitespace squashed) equals the line's fallback.
- **The self-test line** is `kit: the token-block rules catch each fault in their fixtures`. It holds an inline fixture that passes, and one mutation per fault, each expected to print its problem:
  - something before the marker;
  - `/* Tokens */` as the marker;
  - `display:flex` in the block;
  - two declarations on one line;
  - a line break in a default;
  - a comment in the block;
  - a mismatched suffix;
  - a styling rule reading a token, written as `var(--margin`, `VAR(--margin`, `var( --margin` and with a line break after `var(`;
  - a styling rule reading a public name;
  - an undeclared private name;
  - a public name declared in a styling rule;
  - a private name declared outside the block;
  - a block line `--_switch-width: var(--switch-width, …)` (a token name);
  - the manifest out of order, with a wrong default, with an extra name or a missing one;
  - `opacity: 0.45` in a styling rule;
  - a `var()` in a base file;
  - a wrong colour fallback;
  - an `em` outside a block line;
  - a commented-out block line, which must leave the manifest's name unmatched.
- **`scripts/CLAUDE.md`** item 2 gains this sentence, net 0 lines (60 of 60), each line under 70 words: "A stylesheet holding `/* tokens */` keeps the token-block rules in place of these (`kit/CLAUDE.md`, Properties): first rule, one token per line, styling rules read only its private names and the channels, and the manifest equals its public names; `kit: the token-block rules catch each fault in their fixtures` proves each rule bites."
- **Proof:**
  - +1 static line (68).
  - Make `varCalls` case-sensitive once: the self-test goes red. Restore.
- **Depends on:** none.

**S3. The reach lines**

- **Folder:** `scripts/`
- **Files:** `scripts/check.mjs`.
- **Contract:** none.
- **Three new lines per engine**, in the kit part, built on `cases.js`. A test sentinel is chosen by the name's suffix:

  | Suffix | Sentinel |
  |---|---|
  | `-bg`, `-fg`, `-color`, `-fill` | `rgb(1, 2, 3)` |
  | `-focus-ring` | `3px dotted rgb(1, 2, 3)` |
  | `-opacity` | `0.5` |
  | `-font-weight` | `900` |
  | `-text-transform` | `lowercase` |
  | `-duration` | `0.5s` |
  | `-easing` | `linear` |
  | `-font` | `serif` |
  | anything else | `3px` |

  1. `<engine>: every listed property restyles its component, set on the element`. Every manifest property, set inline, changes the snapshot in at least one case. It fails and names the property and the cases tried.
  2. `<engine>: a listed property set on an ancestor reaches its component exactly when its stylesheet has a token block`. The same test, with the value set on a wrapper.
  3. `<engine>: each state driver produces its state` (the `:state()`, `:focus-visible` or `:popover-open` it claims).
- **Proof:**
  - +3 per engine (207/206/206).
  - Line 2 is not vacuous at S3: it asserts that no unconverted component reaches, which is true today because each tag declares its properties.
  - Break once: remove `--button-fg` from `color:` in `button.css`, and line 1 is red for that name.
  - Report each engine's kit-part time. It must stay under 30 s against the 60 s bound.
- **Depends on:** S1, S2.

**S4. Pilot: `ui-button`**

- **Folder:** `kit/`
- **Files:** `kit/components/button/button.css`, `button.manifest.ts`, `kit/manifest.ts`, `kit/CLAUDE.md`, `kit/test/browser.test.js`.
- **Contract:** `properties` has 32 names. `tokens` and `colors` are unchanged.
  - The 12 existing names keep their defaults.
  - New names:
    - `--button-primary-bg` and `--button-primary-border-color`: `var(--color-accent, teal)`;
    - `--button-primary-fg`: `var(--color-on-accent, white)`;
    - `--button-quiet-bg` and `--button-quiet-border-color`: `transparent`;
    - `--button-pressed-bg`: `var(--color-tint, gainsboro)`;
    - `--button-pressed-border-color`: `var(--color-ink, black)`;
    - `--button-quiet-pressed-bg`: `transparent`;
    - `--button-quiet-pressed-fg`: `var(--color-ink, black)`;
    - `--button-sm-height`: `var(--nested-height, calc(24em / 14))`;
    - `--button-sm-padding-inline`: `var(--margin, 0.5em)`;
    - `--button-sm-gap`: `calc(var(--gutter, 0.5em) / 2 + var(--margin, 0.5em))`;
    - `--button-sm-radius`: `var(--nested-radius, calc(3em / 14))`;
    - `--button-sm-icon-margin`: `calc(-1 * var(--margin, 0.5em))`;
    - `--button-sm-icon-box-size`: `var(--nested-height, calc(24em / 14))`;
    - `--button-sm-icon-glyph-size`: `var(--text-label, 1em)`;
    - `--button-font-weight`: `500`;
    - `--button-line-height`: `1`;
    - `--button-focus-offset`: `2px`;
    - `--button-disabled-opacity`: `0.45`.
  - **Styling rules** keep today's selectors, in today's order. Each sets the CSS properties its old redefinition fed, on the elements that read them. For example, `ui-button[size="sm"] > ui-icon { margin-inline: var(--_button-sm-icon-margin); width: var(--_button-sm-icon-box-size); height: same }` and `… > ui-icon > svg { width: var(--_button-sm-icon-glyph-size); height: same }`.
  - **`kit/manifest.ts` `properties` doc:** "Its own custom properties, public names `--<id>-<role>`. In a stylesheet with a token block (`/* tokens */`) the kit never declares one: the block reads each, with this default, into `--_<id>-<role>`, so a page sets it on the element or any ancestor. In one without, each is declared on the bare tag with this default."
  - **`kit/CLAUDE.md` Properties line, replaced:** "**Properties.** The first rule inside `@layer kit` is `/* tokens */` and one rule on the bare tag, one `--_<id>-<role>: var(--<id>-<role>, <default>);` per line, defaults over a token and its fallback. Every variant and state reads its own (`--<id>[-<variant>][-<state>][-<part>]-<role>`), and so does every look literal. Styling rules read only these and `--pn`, `--rows`, `--popup-*`, `--radius-start`/`-end`, `--tw`/`--th`/`--at`. The kit never declares a public name. A stylesheet without the marker keeps the older form until this goal ends."
  - **`kit/CLAUDE.md` Parts line:** "…a property resolves on the component's tag; a part only inherits it; an ancestor of the component may set the public name."
  - Net 0 lines.
- **New suite test:** "a public button name set on an ancestor, on the tag or inline reaches its own state only".
  - `<style>.toolbar { --button-bg: gold }</style>`: a default button inside is `rgb(255, 215, 0)`. A primary inside stays `color('var(--color-accent)')`, and a pressed one stays tint.
  - `.toolbar { --button-primary-bg: gold }` makes the primary gold.
  - `ui-button { --button-bg: gold }` and `style="--button-bg: gold"` make the default gold and leave the primary alone.
- **Proof:**
  - +1 static (69) and +1 per engine (208/207/207).
  - Reach line 2 now requires button to reach.
  - `paint button card join stack --pages` gives 0 differences.
  - The headless line for button stays green.
  - Break once: declare `--button-bg` in a styling rule, and S2's (c) goes red.
- **Depends on:** S2, S3.

**S5–S9. The rest, in five groups**

- **Folder:** `kit/`
- **Files:** each component's `.css` and `.manifest.ts`, and only what is noted per group.
- **Contract** for every group:
  - The existing names and defaults stay. In derived defaults, each sibling `var(--<id>-x)` becomes `var(--_<id>-x)`: checkbox, radio and switch `min-height`, margin, glyph or dot size, switch `track-radius` and `checked-shift`, and textarea `min-height`.
  - `tokens` and `colors` are unchanged.
  - Stylesheet header comments are rewritten to be true (input, number and textarea say "declared on the bare tag" today).
- **Proof** for every group:
  - +1 static line per component.
  - Reach line 2 covers the group's components.
  - `paint <ids> --pages` gives 0 differences.
  - The headless and geometry lines stay green.
  - Tests 1747–1759 stay green unedited.

**S5. `icon`, `join`, `stack`, `card`, `radio-group`**

- **icon** (4 names):
  - `--icon-sm-glyph-size`: `var(--icon-sm, 1em)`;
  - `--icon-lg-glyph-size`: `var(--icon-lg, 1.5em)`.
- **join** (2 names): `ui-join > :first-child { --radius-start: var(--_join-radius) }`.
- **stack** (7 names):
  - `--stack-row-gap`: `var(--row-gap, 0.875em)`;
  - `--stack-gap-field`: `var(--field-gap, 0.4375em)`;
  - `--stack-gap-row`: `var(--row-gap, 0.875em)`;
  - `--stack-gap-surface`: `var(--surface-padding, 1.5em)`;
  - `--stack-gap-section`: `var(--section-gap, 1.5em)`;
  - `--stack-gap-page`: `var(--page-margin, 2.375em)`.
- **card** (14 names):
  - `--card-dialog-padding`: `calc(var(--dialog-padding, 2.375em) - var(--border, 1px))`;
  - `--card-dialog-radius`: `var(--dialog-radius, 1.5em)`;
  - `--card-dialog-border-color`: `var(--color-edge, lightslategray)`;
  - `--card-heading-font-weight`: `600`.
- **radio-group** (1 name): the block only.
- Static count +5.

**S6. `checkbox`, `switch`, `radio`, and `toggle/toggle.css`**

- `toggle.css` keeps `display`, `cursor`, `user-select`, `pointer-events` and `[hidden]`. Its `outline-offset` and `opacity` move into `checkbox.css` and `switch.css`.
- **checkbox** (17 names):
  - `--checkbox-mark-fg`: `transparent`;
  - `--checkbox-checked-mark-bg` and `--checkbox-checked-mark-border-color`: `var(--color-accent, teal)`;
  - `--checkbox-focus-offset`: `2px`;
  - `--checkbox-disabled-opacity`: `0.45`.
- **switch** (19 names):
  - `--switch-checked-track-bg`: `var(--color-accent, teal)`;
  - `--switch-thumb-radius`: `50%`;
  - `--switch-focus-offset`: `2px`;
  - `--switch-disabled-opacity`: `0.45`.
- **radio** (18 names):
  - `--radio-mark-radius` and `--radio-dot-radius`: `50%`;
  - `--radio-dot-bg`: `transparent`;
  - `--radio-checked-mark-bg` and `--radio-checked-mark-border-color`: `var(--color-accent, teal)`;
  - `--radio-focus-offset`: `2px`;
  - `--radio-disabled-opacity`: `0.45`.
- Static count +3.

**S7. `input`, `number`, `textarea`** (`text.css` is unchanged)

- **input** (24 names). The kbd's border reads `--_input-border-width`.
  - `--input-user-invalid-border-color`: `var(--color-bad, brown)`;
  - `--input-affix-font-weight`: `500`;
  - `--input-focus-offset`: `2px`;
  - `--input-disabled-opacity`: `0.45`.
- **number** (18 names):
  - `--number-user-invalid-border-color`: `var(--color-bad, brown)`;
  - `--number-focus-offset`: `2px`;
  - `--number-disabled-opacity`: `0.45`.
- **textarea** (19 names):
  - `--textarea-mono-line-height`: `calc(1.5 * var(--text-label, 1em))`;
  - `--textarea-mono-min-height`: `max(calc(2 * var(--control-height, calc(38em / 14))), calc(var(--rows, 2) * var(--_textarea-mono-line-height) + 2 * var(--inset, calc(6em / 14)) + 2 * var(--border, 1px)))`;
  - `--textarea-mono-radius`: `var(--control-radius, calc(10em / 14))`;
  - `--textarea-mono-text-padding`: `var(--inset, calc(6em / 14)) calc(var(--text-edge, 1em) - var(--border, 1px))`;
  - `--textarea-user-invalid-border-color`: `var(--color-bad, brown)`;
  - `--textarea-focus-offset`: `2px`;
  - `--textarea-disabled-opacity`: `0.45`.
- Static count +3.

**S8. `select`, `option`, `slider`**

- **select** (26 names). The list's border reads `--_select-border-width`.
  - `--select-user-invalid-border-color`: `var(--color-bad, brown)`;
  - `--select-focus-offset`: `2px`;
  - `--select-disabled-opacity`: `0.45`.
- **option** (8 names): `--option-selected-font-weight`: `500`.
- **slider** (13 names):
  - `--slider-focus-offset`: `2px`;
  - `--slider-disabled-opacity`: `0.45`.
  - The bare-tag styling rule keeps `--tw: var(--_slider-thumb-width); --th: var(--_slider-track-height); --at: …`, so `browser.test.js:2151` is unedited.
  - The notes on `--slider-thumb-width` and `--slider-track-height` become: "The stylesheet's `--tw` (`--th`) carries it to the thumb and the track."
- Static count +3.

**S9. `field`, `field-group`, and the suite's column test**

- **Files:** also `kit/test/browser.test.js` (the only conversion step that touches it).
- **field** (11 names):
  - `--field-invalid-help-fg`: `var(--color-bad, brown)`;
  - `--field-label-font-weight`: `500`;
  - `--field-inline-label-font-weight`: `400`.
  - The `--field-label-column` note becomes: "The inline label column. Set it on the field or on any ancestor."
- **field-group** (10 names):
  - `--field-group-heading-font-weight`: `500`;
  - `--field-group-heading-text-transform`: `uppercase`.
- **The column test** (`kit/test/browser.test.js:2003–2005`): the expected values become `[120, 50, 50, 120]` and its comment and message say an ancestor's value reaches the field.
- Static count +2 (85).
- **Depends on** (S5–S9): S4.

**S10. Every component has a block**

- **Folder:** `scripts/`
- **Files:** `scripts/check.mjs`, `scripts/CLAUDE.md`.
- **Contract:** none.
- **Changes:**
  - The token-block line runs for every component with `properties`. One without the marker fails with "no `/* tokens */` block".
  - `ui-tier` keeps `properties: []` and no block.
  - `propertyProblems` and its unmarked path are removed. Reach line 2 is renamed `<engine>: every listed property set on an ancestor reaches its component`.
  - `scripts/CLAUDE.md` item 2: the sentence from S2 loses "in place of these", and the old property sentences it superseded are removed. Net ≤ 0 lines.
- **Proof:**
  - Static stays 85. Per engine 208/207/207, total 707.
  - Remove the marker from `stack.css` once: its line goes red. Restore.
- **Depends on:** S5–S9.

**S11. The record**

- **Folder:** `kit/`, plus `docs/` and `demo/`.
- **Files:**
  - `kit/CLAUDE.md`: drop the "until this goal ends" clause. Consume gains one line: "Restyle with public names: `--<id>-…` set on `:root`, a theme class, an ancestor or the element; the manifest's `properties` lists each with its default." Result ≤ 60 lines.
  - `kit/manifest.ts`: drop the "In one without" sentence.
  - `docs/model.md`: "What `check` does with them": "the manifest's `properties` equal the public names its token block reads".
  - `docs/decisions.md`: D25, the token block. It records:
    - the user's three points;
    - each item under "Picked, not confirmed";
    - 170 names growing to 243;
    - which D23 consequences it replaces: the tag-only setting, the leak into states, and `--field-label-column` not reaching from an ancestor. D23 itself stays as written.
  - `demo/index.html`: a new first card, "Token blocks", 22 Nov 2026 · 0.29.0. Its live example is a `div style="--button-bg: var(--color-tint)"` holding a default and a primary `ui-button`. "Icons by name" is removed.
  - `package.json` and `package-lock.json` (both places): 0.29.0.
  - Root `CLAUDE.md`, docs row: "three records to act on", without `component-tokens.md`.
  - Delete `docs/component-tokens.md`.
- **Contract:** none.
- **Proof:**
  - `npm run check` 707, entry-file budget green.
  - `paint` (components) 0 differences.
  - `paint --pages`: the jig 0; the demo 0 outside "Recent builds".
- **Depends on:** S4. It may run with S10; its demo card needs S5–S9 merged only for `paint --pages`.

```
PARALLEL
```

- **Order:** S1 with S2 · S3 · S4 · S5–S9 together · S10 with S11.
- **Who edits the shared files:**
  - `scripts/check.mjs`: S2, S3 and S10 only, in series.
  - `kit/test/browser.test.js`: S4 and S9 only.
  - `kit/CLAUDE.md` and `kit/manifest.ts`: S4 and S11.
  - `scripts/CLAUDE.md`: S2 and S10.
- **Generated files.** `demo/dist/demo.html` and `jig/dist/jig.html` inline every stylesheet, so S5–S9 collide there. Take either side at merge, rerun `npm run build`, and commit the result.

```
RISKS
```

**Picked, not confirmed (for the orchestrator to record):**
1. **The marker** is `/* tokens */`, as the first text inside `@layer kit {`. Explanatory comments sit above `@layer`. The block has no comments and one line per token.
2. **The private prefix** is `--_<id>-`, with the same suffix as the public name.
3. **The name scheme for new names** is `--<id>[-<variant>][-<state>][-<part>]-<role>`: state before part, following the confirmed `--radio-checked-dot-bg`.
   - `--stack-gap-<value>`, because `--stack-row-gap` would otherwise mean two things.
   - The 170 existing names stay, including the part-first ones (`--field-label-inline-*`, `--input-kbd-*`, `--select-list-*`). That is why the field holds both `--field-label-inline-fg` and `--field-inline-label-font-weight`.
4. **A variant or state gets one token per role it sets today**, and no cross product. Its styling rule keeps today's selector and order.
5. **These literals become tokens:** weight, line height, text-transform, opacity, outline-offset, a 50% radius and `transparent`. Layout mechanics stay literals. Defaults without a semantic token keep the literal; no token is added to `tokens/`.
6. **Derived defaults read sibling private names**, and the manifest default shows that text.
7. **Base files** hold no `var()`; toggle's two literals move out.
8. **The small button styles its icons directly.**
9. **Channels kept:** `--pn`, `--rows`, `--popup-*`, `--radius-start` and `--radius-end` (declared by `join.css` only), and `--tw`, `--th`, `--at` (slider only).
10. **`ui-tier`** has no block.
11. **The look-property list** in rule (h).
12. **Block order** is the manifest's order.
13. **Version and decision:** 0.29.0 and D25.

**What could fail:**
- **Compound states** (primary+pressed, quiet+pressed, sm+primary, `[row][gap]`, mono+user-invalid) depend on rule order. `paint` covers them, and nothing in `check` does.
- **The kit-part time.** The reach lines and drivers add to the 60 s bound per engine. If they exceed 30 s, S3 stops and the replan moves them.
- **False sentences** were most of the last loop's first-review failures. Watch the stylesheet headers, the manifest notes, the transitional clauses (S4 to S11), and `scripts/CLAUDE.md` at 60 of 60 lines.
- **A small button's icon that is itself a `.scope`** now takes the button's size. Same rule as for parts (D23); not in `paint`'s fixtures.

**Known gaps in `docs/STATE.md` this touches** (for the orchestrator's STATE update):
- Closes D23's "a page's value on the bare tag or inline beats a state's or variant's redefinition" and "`--field-label-column` set on an ancestor does not reach a field".
- Closes "nothing guards 'a variant redefines the property'" (rules e, f, j).
- Narrows "a token read in an unlisted custom property passes": the button's `--slot` is gone; the slider's `--tw` now carries a private name.
- The headless line's blind spots on colour and pseudo-elements are covered by `paint` during this loop only.
- Open decision 7 and every value assigned to the user are untouched.
- The WebKit locked-screen gap is the reason every driver uses keys, not the mouse.

The plan is built on these files, all in the loop's worktree:
- `docs/component-tokens.md`
- `scripts/check.mjs` (lines 77–161 and 590–641)
- `kit/test/browser.test.js` (lines 1747–1759, 2003–2005 and 2151)
- `kit/manifest.ts` (line 52)
- `kit/CLAUDE.md` (lines 62–63)
- `scripts/CLAUDE.md`
- `kit/components/*/*.css`


## Replan of S3, 2026-11-22

S3 as first planned was built and green, but its lines took the kit part past the plan's 30 s limit (Chromium 31.2 s, WebKit 39.0 s). The planner's replan follows; it replaces S3 above and amends the later steps' proofs as it says.

I've replanned S3. The plan's design was wrong: the reach lines spend their time waiting on the page between measurements, and they sit inside the kit suite's one 60 s bound. Taking snapshots is cheap. The amended S3 below fixes both.

```
GOAL      Every component stylesheet opens with a marked token block (as in the plan); this replans S3, "The reach lines", only.
QUESTIONS none
```

**What was wrong with the plan's design**

I measured this with a probe against S3's worktree (a scratch probe, not kept). Per engine, Chromium / Firefox / WebKit:

| Cost | Chromium | Firefox | WebKit |
|---|---|---|---|
| One settle (three chained `setTimeout(0)`) | 13.6 ms | 12.3 ms | 21.9 ms |
| One full `snapshot` (about 380 longhands), serialised | 1.3–1.9 ms | 0.8–1.3 ms | 0.7–1.4 ms |
| A state driver, per state case | 12–30 ms | 12–29 ms | 14–46 ms |
| Loading a suite page without its tests | 34 ms | 141 ms | 49 ms |

- **Waits, not snapshots.** The built code settles twice for each name it tests, and again around each set-all, in two modes. That is 25–45 ms of waiting per name, against about 1.5 ms of measuring. A cheaper snapshot would change nothing.
- **The wrapper test grows.** At S3 the wrapper pass stops early, because no component reaches from an ancestor yet. From S4 on it runs the full per-name loop, so S3's own numbers understated the end state.
- **One bound cannot hold.** The cost grows with the number of cases (146 today), which grows with each new component. Any fixed bound per engine, 30 s or 60 s, is crossed by a later goal.
- **The case table was split.** The builder's EXTRA markups lived in `check.mjs`, where `paint` cannot see them. Walking the 73 new names against `cases()` shows two problems:
  - No case renders an unchecked checkbox, because the example is `checked`. After S6, line 1 would fail for `--checkbox-mark-bg`, `--checkbox-mark-border-color` and `--checkbox-mark-fg`.
  - `paint` never renders the input's kbd, switch or affix, which S7 rewrites. Nor does it render an unchecked checkbox, so S6's proof is blind there.
  - S5–S9 cannot add cases themselves: they run in parallel and may not edit `check.mjs`.

```
STEPS
```

**S3. The reach lines (amended)**

- **Folder:** `scripts/`
- **Files:**
  - `scripts/check.mjs`
  - `kit/test/cases.js`
  - `scripts/CLAUDE.md` (lines 33 and 52 edited in place, net 0, 60 of 60 non-blank lines)
- **Contract:** none (no manifest).

*The sentinel, chosen by the name's suffix, first match wins:*

| Suffix | Sentinel |
|---|---|
| `-radius` | `7px` (the nested radius is 3px at every size) |
| `-focus-ring` | `3px dotted rgb(1, 2, 3)` |
| `-bg`, `-fg`, `-color`, `-fill` | `rgb(1, 2, 3)` |
| `-opacity` | `0.5` |
| `-font-weight` | `900` |
| `-text-transform` | `lowercase` |
| `-duration` | `0.5s` |
| `-easing` | `linear` |
| `-font` | `serif` |
| anything else | `3px` |

*Where the lines run:*
- They leave the kit part. They become a fourth part per engine, the "reach part", after the demo and the jig part, awaited and run on its own.
- It runs only if neither earlier part was abandoned. The two FAIL messages of the demo and the jig part gain "the reach lines did not run".
- Its page is `${base}/kit/test/`. A page route answers `kit/test/browser.test.js` with one import of each registry define file and `window.reachReady = true`. The page then has the suite's stylesheets in the suite's order, and none of the suite's leftover state. Call `bringToFront()` after it loads.
- The page gets the same `drive` as the suite page. The suite's `drive` becomes one helper, exposed on both pages.

*How it is bounded:*
- `REACH_BOUND_MS = 20000`, applied with `bounded` to the page load and separately to each component's `page.evaluate`. There is no bound for the part as a whole, so new components never press against a limit.
- On a timeout, it prints one FAIL-only line: `<engine>: the reach lines timed out at ui-<id> after 20s`, or `<engine>: the reach page did not load in 20s`, with the page's errors. Late lines are dropped, the browser is closed, and the next engine runs.

*How each case is measured* (all in `kit/test/cases.js`'s terms):
1. Mount the case in a `.scope` host at 17px, holding a wrapper `div`.
2. Set the case's `attrs` on the root, then call `apply`. A driver that throws sends the case to line 3, and lines 1 and 2 skip it.
3. Make the base hold still: snapshot, settle, snapshot, up to three settles. A case that never holds still also goes to line 3 and is skipped.
4. Then, synchronously, with no `await`, for each mode (inline on the root, then on the wrapper):
   - Set every name not yet found in this mode, snapshot, and unset them.
   - If that snapshot equals the base, the mode is done.
   - Otherwise, for each such name: set it, snapshot, unset it.
   - If that snapshot differs from the base, snapshot again. A change counts only if this second snapshot equals the base. If it does not, the case did not hold still: it goes to line 3 and its results are dropped.
5. The redundant settle after `apply` goes; `apply` already ends in `later`.

*The three lines per engine* (lines 1 and 2 keep their names):
1. `<engine>: every listed property restyles its component, set on the element`.
2. `<engine>: a listed property set on an ancestor reaches its component exactly when its stylesheet has a token block`. "Reaches" means it changed a snapshot in at least one case.
3. Renamed to `<engine>: each case reaches its state and holds still`. It fails on a driver that did not produce its `:state()`, `:focus-visible` or `:popover-open`, and on a case whose snapshot kept moving.

*`kit/test/cases.js`:*
- `cases(manifest)` also returns its component's fixed cases from an `EXTRA` table, with `attrs: {}`, `root` the tag and `state` as given:
  - **input:** `extra · affix, kbd and switch`: `<ui-input name="k" aria-label="Site"><span>https://</span><span data-part="text"></span><kbd>K</kbd><ui-switch aria-label="Exact"></ui-switch></ui-input>`
  - **number:** `extra · icon`, the builder's markup.
  - **radio:** `extra · chosen, focus-visible`, the builder's markup, with state `focus-visible`.
  - **checkbox:** `extra · unchecked`: `<ui-checkbox name="updates">Email me updates</ui-checkbox>`
- `standIns` also scans the extras' markup.
- The header comment says all of this.

*`scripts/CLAUDE.md`:*
- Line 33 ends: "…then the demo and the jig, then the reach lines on a page of their own."
- Line 52 becomes: "The demo and the jig share a bound of 180s per engine: `FAIL <engine>: the demo and the jig timed out`. If they finish, the three reach lines (`kit/test/cases.js`) run last, on the suite page with its tests replaced by the kit's define files, each component bounded at 20s: `FAIL <engine>: the reach lines timed out at ui-<id>`."

*Proof:*
- **Counts:** +3 per engine (207/206/206), 687 in all, and no FAIL-only reach line.
- **Kit part time:** within 2 s of its time before S3 (12.8 / 11.5 / 10.9 s).
- **Reach part time,** reported per engine: the total, the slowest component, and that component's split into waits (mount, drivers, settles), inline measuring and wrapper measuring, from `performance.now()` sums the evaluate returns.
  - Predictor for the end state: waits + 2 × inline measuring for the slowest component must be under 7 s in every engine.
  - Past 7 s, S3 stops and comes back to the planner.
- **Break each once, then restore:**
  - Remove `--button-fg` from `color:` in `button.css`: line 1 is red, naming it.
  - Delete `--stack-gap: var(--group-gap, 1.1875em);` from `stack.css`'s bare-tag rule: line 2 is red, saying `--stack-gap` reaches `ui-stack`.
  - In the page function, never resolve for `join`: exactly one FAIL, `… timed out at ui-join after 20s`. Every kit and pages line of that engine has already printed, the next engine runs, and the exit is 1.
  - In one case, change the host's padding on a 0 ms interval: line 3 is red, naming that case as not holding still.
- **Paint:** `paint --pages` gives 0 differences in 3 engines, with checkbox, input, number and radio each one case more than before.
- **Depends on:** S1, S2.

**The builder's six findings**

| # | Finding | Amended S3 |
|---|---|---|
| 1 | `7px` for `-radius` | Kept, now in the sentinel table |
| 2 | EXTRA table in `check.mjs` | Changed: moves into `cases()` in `cases.js`, plus an unchecked checkbox and a leading span affix, so `paint` covers them |
| 3 | Reach sets the case's attributes before `apply` | Kept |
| 4 | A change counts only if removing it puts the snapshot back | Rule kept. Changed: measured with no wait, against a base made to hold still once per case; a case that moves goes to line 3 instead of being retried for each name |
| 5 | `.scope` host at 17px | Kept, now in the contract |
| 6 | A case whose driver throws shows only in line 3 | Kept; cases that do not hold still join it |

Kept as well: the sentinel function, the error catch on each evaluate, and line 1's message.

**Later steps' text**
- **S4 Proof** gains: report the reach part per engine; the slowest component stays under 7 s.
- **S5–S9** shared Proof gains the same bullet.
- **S6 and S7:** their `paint` runs now include the unchecked checkbox and the input's affix, kbd and switch. No text change is needed.
- **S10:** unchanged. It renames line 2 only, and the counts 208/207/207 and 707 hold.
- **S11:** unchanged.
- **RISKS, "The kit-part time":** replaced by the line in RISKS below.
- **Picked, not confirmed,** three additions:
  - 14: the reach part's place, and its 20 s bound per component with a 7 s working limit.
  - 15: the `7px` radius sentinel and the 17px host.
  - 16: the four extra markups.

```
PARALLEL  none: S3 runs alone. "Who edits the shared files" becomes:
          scripts/CLAUDE.md: S2, S3, S10.  kit/test/cases.js: S1, S3.
          S3's builder works in token-blocks-step-3 on top of its uncommitted diff.
```

```
RISKS
```
- **Measuring with no wait** assumes a custom property's effect shows in computed style and boxes within the same task. No kit class reads a token. `place()` reads `margin-block-start`, which the snapshot sees directly. If an engine starts transitions late, the second snapshot after removing a name catches it.
- **Cases, not names, now set the cost.** An estimate from the measurements is about 6 to 12 s per engine. The per-component bound means new components lengthen the run without tripping a limit. The 7 s working limit is the early warning.
- **The new reach page.** If a define file fails to import, `reachReady` never sets and the load bound fires as one FAIL. The engine loses only its reach lines.
- **A hang in the demo and the jig now also costs that engine its reach lines.** This is the same policy as a kit timeout, which already costs the demo and jig lines. The FAIL message says so.
- **False sentences:** lines 33 and 52 of `scripts/CLAUDE.md` (at 60 of 60), the header of `cases.js`, and line 3's new name.
- **Known gaps in `docs/STATE.md`:**
  - The WebKit locked-screen gap: drivers remain keys only.
  - The `check` failure-path gap: the reach timeout is a new failure path, proved by the forced hang above.

