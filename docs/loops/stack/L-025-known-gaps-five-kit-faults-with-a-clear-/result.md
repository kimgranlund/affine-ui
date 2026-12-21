# L-025: result

Status: record.

Five faults from `docs/STATE.md` "Known gaps", each fixed at the cause. Each has a test that failed first in Chromium, Firefox and WebKit (`node scripts/check.mjs --only checkbox,input,button,join,roving,toggle-group`, 24 FAIL lines: 8 tests × 3 engines) and passes after. Before any edit, the test files of every touched component and every `roving` user (checkbox, switch, input, number, textarea, button, join, select, roving, toggle-group, tabs, menu, menubar, context-menu, tree, carousel, radio-group, listbox, block-index, field, element, combobox, date-picker, otp) passed 467 lines an engine with 0 FAIL. After the fixes the same run passes 475 an engine (the 8 new tests) with 0 FAIL and 0 skip.

## 1. A link inside a checkbox or a switch

- **Cause.** The click listener in `kit/components/toggle/toggle.js` toggled on every click that reached the element, whatever its target.
- **Fix.** A click whose target is, or is inside, an interactive descendant (`a[href]`, `area[href]`, a native button, input, select, textarea or summary, anything with a `tabindex`, editable content), or another kit form control (a `UIFormElement` between the target and the element: a `ui-input`'s host has no tabindex, so a click on its padding would otherwise toggle), returns before the change path. It is not prevented, so a link still navigates. A click on the element's own text, its mark or its track still toggles. The keyboard path needed no change: `press()` in `kit/components/shared.js` already acts only when the key's target is the element itself.
- **The validator's refusal stays.** In WAI-ARIA 1.2, `checkbox` has "Children Presentational: True", and `switch` is a subclass of `checkbox` that inherits it. So a link inside either is flattened to text in the accessibility tree and is not announced as a link. The refusal is the built-in `accepts` rule (the label accepts `text` and `icon`). No manifest held a link counter-example. The checkbox and switch manifests now say this in `behaviour`.
- **Red → green.** "ui-checkbox and ui-switch: a click on a link, a button or a kit control inside does not toggle…" (`kit/test/checkbox.test.js`). It was red in all three engines: `got [false,true,5,…]`, meaning five clicks on the inner link, its text, a native button, a `ui-button` and the switch's link fired five changes. It is green after. A sixth click, on a nested `ui-input`'s own box, was added after the first fix; with the `UIFormElement` clause removed it is red in all three engines (`got [true,false,1,…]`), and green with it.

## 2. A nested control's change marked the text box

- **Cause.** `UIFormElement.setup()` in `kit/core/form.js` touched the element on every `change` that bubbled to it, a nested switch's included.
- **Fix.** Only a `change` whose target is the element itself touches it. No kit element dispatches `change` on its text part (`announce()` dispatches on the host), so "the element or its own text part" comes down to `event.target === this`. `input` never touched the element, before or after. `invalid` does not bubble.
- **Red → green.** "ui-input: a nested control's change does not mark the box…" (`kit/test/input.test.js`). It was red in all three engines: `expected [true,true,false,null], got [true,true,true,"true"]`. After the fix the switch's toggle leaves the input unmarked, and its own `setValue` then `clear` marks it.

## 3. A submit button outside its form

- **Cause.** The hidden native submit part sits inside `ui-button` and had no `form` attribute. Its form owner was therefore its ancestor form (none), not the form the host's `form` attribute names. `requestSubmit(part)` on that form threw NotFoundError.
- **Fix.** The part carries the host's `form` attribute, written in the type effect and kept in step by a MutationObserver on the host's `form` attribute. The part's owner is then the host's form, so the part is the submitter as before and its name and value are in the data. As a guard, the click handler syncs the attribute again and passes the part only when the form owns it, else it submits with no submitter. That fallback is never reached in the tests.
- **Red → green.** "ui-button: type="submit" with a form attribute, outside that form, submits it…" (`kit/test/button.test.js`). It was red in all three engines with the platform's error: Chromium "Failed to execute 'requestSubmit' on 'HTMLFormElement': The specified element is not owned by this form element.", Firefox "HTMLFormElement.requestSubmit: The submitter is not owned by this form.", WebKit "The specified element is not owned by this form element.". After the fix, a click and Enter submit with `event.submitter` the part and `FormData(form, submitter)` `{ q: 'x', act: 'save' }`. A changed attribute moves the part to the other form, and a removed one leaves both with no form. The button manifest's `submit` value note and `submit` part now say so.

## 4. Number and select in a join; a hidden first child; RTL corners

- **Cause.** `number.css` and `select.css` read their own radius only. `join.css` set `--radius-start` on `:first-child`, which can be a hidden child. Its grow rule named only input and number. `button.css` and `input.css` spread the two tokens over physical corners (the `border-radius` shorthand), so under `dir="rtl"` the round corners landed on the inner sides.
- **Fix.**
  - Button, input, number and select now read `--radius-start` on `border-start-start-radius` and `border-end-start-radius`, and `--radius-end` on the two `*-end-radius` longhands.
  - The first drawn child, `ui-join > :not([hidden]):not(:not([hidden]) ~ *)`, takes the start corners, mirroring the last-drawn rule.
  - `ui-select` grows in a join as the input and number do.
  - `joinable` is derived from the stylesheet (`readsRadiusStart` in `scripts/lib.mjs`), so the catalog and `join-needs-joinable` accept number and select with no validator edit.
  - The join manifest now lists the four controls. Its rule text names `ui-textarea` as the one that keeps its corners, its counter-example is a textarea in a join (was a number), and it has a second example: a number, a select and a button.
  - The select's "Not in ui-join yet" sentence and the number's behaviour now say they join; `--number-radius` and `--select-radius` carry the note `--button-radius` has (no effect inside a join). `ui-textarea` stays refused, as the brief asked.
  - The validator fixture in `scripts/check.mjs` that uses `ui-select` as the refused child is left as it was. It runs on a fixture catalog whose select stylesheet reads `--radius-start` only inside a comment, which is what that line tests.
- **Red → green.** Three tests in `kit/test/join.test.js`, all red in the three engines before:
  - number, select and button: `got [[8,8,8,8],[8,8,8,8],[0,8,8,0]]`
  - hidden first child: `got [[0,0,0,0],[0,8,8,0]]`
  - RTL: `got [[8,0,0,8],[0,8,8,0],[8,8,8,8],[8,8,8,8]]`, where the input's round corners are on its left, the inner side

  All three are green after. The validator half: `npm run validate -- --fragment -` on the number, select and button markup gives 0 errors, and on a textarea in a join it gives `join-needs-joinable`. Before the fix, the old counter-example ("A number in a join") recorded that refusal, and `check` ran it.

## 5. Roving gave the tab stop to an item that cannot take focus

- **Cause.** Roving's tab-stop choice in `kit/core/roving.js` filtered by `disabled` only.
- **Fix.**
  - In focus mode, the stop goes to the current item or the first enabled item that can take focus. An item can take focus when `checkVisibility({ visibilityProperty: true })` holds and it has no `[inert]` ancestor. That excludes `hidden`, `display: none` (its own or an ancestor's) and `visibility: hidden`.
  - When no enabled item can take focus (the whole composite undrawn, a closed popup), the stop falls back to the first enabled item, as before. A closed menu therefore keeps its one stop.
  - `inert` joins the attributes the observer watches.
  - Moves are untested on purpose: the header still asks the caller to give `items()` only drawn items. A later stylesheet hide stays unseen until the next key, focus or observed change, as recorded.
  - `gridNav` shares the observer and gains only the extra `inert` re-run. Its stop choice is unchanged.
- **Red → green.**
  - Core: "roving: an item hidden, display: none, visibility: hidden or inside [inert] is not the tab stop…" (`kit/test/roving.test.js`). Red: `got ["Item 0"]`.
  - Component: "ui-toggle-group: a first button hidden by display: none, visibility: hidden or an inert ancestor is not the tab stop" (`kit/test/toggle-group.test.js`). Red: `got ["l"]`. The group's `buttons` already drop `[hidden]`, so the test hides by style and by an inert ancestor.

  Both are green after, in three engines.

## Sentences in `docs/STATE.md` "Known gaps" now false

1. "A link written inside a `ui-checkbox` or a `ui-switch` toggles the control when it is clicked: the click listener in `kit/components/toggle/toggle.js` has no target filter. So the validator refuses a link there, and "I agree to the terms" with a link has to put the link outside the control."
   Corrected: "The validator refuses a link inside a `ui-checkbox` or a `ui-switch`: in ARIA their children are presentational (a switch inherits it from checkbox), so a link there is not announced; "I agree to the terms" with a link puts the link beside the control. Where a page writes one anyway, a click on it, or on any interactive element inside, no longer toggles the control (L-025)."
2. "A `ui-number` inside a `ui-join` keeps its own corners: `number.css` does not read `--radius-start`, so the join's manifest no longer lists it and the validator's `join-needs-joinable` rule refuses it. A `ui-button type="submit"` with a `form` attribute, outside that form, throws on activation (`requestSubmit` with a submitter the form does not own); `type="reset"` with `form` works."
   Corrected: delete the bullet.
3. "A nested control's `change` marks its text box as edited: a switch inside a required empty `ui-input` turns the box user-invalid (`kit/core/form.js` listens without a target filter)."
   Corrected: delete the bullet.
4. "In a `ui-join`, `ui-select`, `ui-number` and `ui-textarea` keep their own corners: none reads `--radius-start` or `--radius-end`, so the join's rule `join-needs-joinable` refuses them, and `join.css` does not let a select grow. A small button keeps its own radius there by design."
   Corrected: "In a `ui-join`, `ui-textarea` keeps its own corners (it reads neither `--radius-start` nor `--radius-end`), so `join-needs-joinable` refuses it; a small button keeps its own radius there by design."
5. In the `kit/core/popup.js` bullet: "`kit/core/roving.js` does not test whether an item can take focus: a hidden item named in `items` takes the tab stop."
   Corrected: "`kit/core/roving.js` tests whether an item can take focus only where it puts the tab stop (hidden, `display: none`, `visibility: hidden`, `[inert]`; L-025): a move still lands on an undrawn item named in `items`, so callers still pass drawn items only, and `gridNav` does not test."

## Picks (not confirmed)

- What counts as interactive inside a toggle's label: `a[href], area[href], button, input, select, textarea, summary, [tabindex], [contenteditable]:not([contenteditable="false"])`, and any `UIFormElement`. A `<label>` inside does not count.
- The validator keeps refusing a link in a checkbox or switch (the ARIA reason above). Only the click behaviour changed.
- The part follows the host's `form` attribute live, through an observer, not only at activation. So a `ui-button type="submit" form="x"` outside form x is also a default-button candidate for Enter in x's fields, as a native one is.
- Roving's undrawn test covers the tab stop only. When no item can take focus, the first enabled item keeps the stop.
- `inert` is added to the attributes roving watches (and therefore gridNav's).
- The join's counter-example is now a textarea, and its new example is a number, a select and a button.

## Not verified

- Screenshots, read (Playwright, a server of this layer's on port 18925, kept in the session's scratchpad, Q20): a number, select and button join at 14px in LTR and RTL, an RTL input and button, and a hidden-first join, in Chromium, Firefox and WebKit. Only the outer corners are round in each, on the right at the start under RTL, with one border at each joint; the select fills the row with its chevron at its end. The site's join sheet at 1280px in Chromium shows the textarea pair under Do and do not, the new rule text, and the second example drawn under Examples. The Firefox rows read a few pixels taller than Chromium's in the screenshot at every join, the unchanged input and button one too; not measured further.
- A real navigation from a link inside a checkbox was not followed. The test reads `defaultPrevented` and prevents navigation itself.
- Enter in a field of the far form, with the outside `ui-button` as its default button, was not driven.
- Screen readers: the ARIA reading of a link inside a checkbox is from the spec, not listened to.
