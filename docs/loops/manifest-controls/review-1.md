# manifest-controls: review 1 (pass)

The reviewer's report on the last eight manifests and the schema's close, 2026-11-23, as returned. Its corrected wordings are applied by the lane `manifest-notes`.

```
VERDICT   pass

CHECK     Partial runs, as directed; the full `npm run check` was not run.
          npm run build: exit 0; `git status --short` prints only `?? node_modules`.
          npm run check:static: exit 0, "all checks passed".
          node scripts/check.mjs --only input,number,textarea,checkbox,switch,slider,select,radio-group,field:
            exit 0, 518 pass (185 static; chromium 111, firefox 111, webkit 111; equal because the GC line is not in a partial run), no FAIL, no skip.
          node scripts/check.mjs --only field-group,pages: exit 0, 317 pass (chromium 46, firefox 45, webkit 45), no FAIL, no skip.
          Printed by every run:
            stale  Affine UI Components: demo/dist/demo.html is not what was published (80a7e3c0a40d5ae4); republish it, then set published: "a9df52d6727dea18" in docs/registry.ts
            stale  Affine Geometry Jig: jig/dist/jig.html is not what was published (41c67db950459de7); republish it, then set published: "767cf80c26e2f130" in docs/registry.ts
          npm run validate on demo/index.html, demo/shell.html, jig/jig.src.html, with and without --fresh: exit 0, 0 errors (9, 4 and 4 advice).

FINDINGS  None blocking. Applying any corrected string needs `npm run build`, or both catalog "is current" lines go red.

  False sentences that reach kit/catalog.md
  1. note, sentence. kit/components/input/input.manifest.ts:92. The rule says a ui-switch in an input takes size="sm". ui-switch has no size prop: `<ui-input …><span data-part="text"></span><ui-switch size="sm" aria-label="x"></ui-switch></ui-input>` gives `unknown-attribute@ui-switch`; without size it passes.
     Corrected: "A ui-button written inside an input is small: set size=\"sm\". A ui-switch inside one takes no size."
  2. note, sentence. kit/components/number/number.manifest.ts:15, avoid.why "a value that is not a number is refused". Live in three engines: typing abc gives value "abc" with badInput, beforechange and input fire, and setValue('xyz') returns true.
     Corrected: "It is a spinbutton: the arrow keys step the value, and text that is not a number makes it invalid, so the form is not submitted; an identifier is text, not a quantity."
  3. note, sentence. The shared `invalid` state at input.manifest.ts:50, number.manifest.ts:48, textarea.manifest.ts:40. `setCustomValidity('No.')` makes all three invalid, so "not by the page" is false. The list "(required, length, type, pattern, range)" omits number's not-a-number and names constraints textarea and number lack.
     Corrected means, input: "The value breaks a constraint (required, minlength, maxlength, type email or url, pattern), or a script set a custom message."
     number: "The value is required and empty, too short or too long, not a number, or outside min and max; or a script set a custom message."
     textarea: "The value is required and empty, too short or too long; or a script set a custom message."
     Corrected reach, all three: "set by the element from its value, or by a script's setCustomValidity()"
  4. note, sentence. checkbox.manifest.ts:38, switch.manifest.ts:38, slider.manifest.ts:37. The reach "set by the element itself, not by the page" contradicts its own means ("a script set a custom message"); live, a custom message makes each invalid.
     Corrected reach, checkbox and switch: "set by the element from required and checked, or by a script's setCustomValidity()". Slider: "only by a script's setCustomValidity()".
  5. note, sentence. checkbox.manifest.ts:15 and switch.manifest.ts:15, avoid.when. kit/catalog.md:523 reads "Avoid when At once, as it changes: use `ui-switch`." and :568 "Avoid when When the form is submitted: use `ui-checkbox`." `when` is free text (scripts/check.mjs:1021-1025 holds only `instead`).
     Corrected: checkbox "It takes effect at once, as it changes"; switch "It takes effect only when the form is submitted".
  6. note, sentence. radio-group.manifest.ts:28, "the first when none is checked". Live: with the first radio disabled the tab stop is the second; when the value names a disabled radio, that radio is checked and the tab stop is the first enabled one.
     Corrected: "Checks the radio whose value equals its own, and makes the checked radio, or the first enabled one when none is checked or the checked one is disabled, the group's one tab stop"
  7. note, sentence. field-group.manifest.ts:29, "that has no layout attribute". The range's own field.css change makes a field written layout="auto" follow too.
     Corrected: "Sets the label layout of each ui-field inside whose layout is auto (no layout attribute, or layout=\"auto\"), through field.css. An inline or hidden group reaches the fields of a group nested in it too: the inner group's stacked does not undo it"

  Missing conditions
  8. note, sentence. select.manifest.ts:44, `open` reach. Live: `el.open = true` opens it; Enter, Space, ArrowUp, ArrowDown, Home, End and a letter open it; Page Down and Escape do not.
     Corrected: "a press on the box, Enter, Space, an arrow key, Home, End or a typed character on the closed box, setOpen(true), or the open property; closed by a pick, Escape, a press outside, focus leaving, setOpen(false) or close()"
  9. note, sentence. select.manifest.ts:45. With no placeholder attribute and every option disabled, the state is on and the box is empty.
     Corrected: "No option is chosen: the box shows the placeholder, muted, or nothing when it has none."
  10. note, sentence. select.manifest.ts:22 says the moments "are under behaviour", but the catalog omits behaviour (kit/catalog.json:827 carries the pointer). The move itself is verbatim: behaviour[0] equals the old note by string comparison. It now opens with no subject and says "at the moments below" (:97).
     Corrected note ending: "The moments at which the choice is made are in this manifest's behaviour, which the catalog leaves out." Prefix behaviour[0] with "`value`: ".
  11. note, sentence. option.manifest.ts:27, "opening starts on the chosen option". Live: with nothing chosen, ArrowDown or `open = true` opens with no active option.
     Corrected: "only while the list is open: opening starts on the chosen option, or on none when no option is chosen, then the select's keys or a pointer moving over it"
  12. note, sentence. checkbox.manifest.ts:36 and switch.manifest.ts:36, `checked` reach. Live, read after `settled`: the property, setChecked() and toggle() reach it too.
     Corrected: "the checked attribute or property, the person's press, setChecked() or toggle()"
  13. note, sentence, low. The `user-invalid` text of all eight says "a failed submit". A script's checkValidity() also marks it (kit/core/form.js listens for `invalid`), seen live on the three text controls. Add "or a script's checkValidity()".

  Types, state, the check
  14. note, sentence. kit/manifest.ts:72 "It holds the old level's value": the close deleted that rule. Corrected: "What it can be: `form-control` exactly when the base is UIFormElement, UITextElement or UIToggleElement." kit/manifest.ts:113 has `examples?`, while line 9 and the check require it (deleting it from radio-group turns its schema line red): drop the `?`.
  15. note, sentence. docs/STATE.md:43 "752 checks pass: 124 static, Chromium 210, Firefox 209 and WebKit 209" is stale. The lane log's last gate reads 1995 passes (Chromium 604, Firefox 603, WebKit 603), so 185 static. docs/STATE.md:105 and :107 and docs/decisions.md:38 name `docs/manifest-review.md`, which this range deleted.
  16. note. scripts/lib.mjs:233. A real manifest with no `kinds` prints its FAIL line, then the check ends in an uncaught TypeError (`m.kinds.join`); nothing after it runs. Exit is 1, so the contract holds. builder.
  17. note. kit/components/field/field.css:30-36, the layout="auto" fix. It works in three engines, but no kit/test file is in the range, and field.test.js and field-group.test.js have no auto case: the check was green while it was wrong. builder.
  18. note. plan.md:191 says the `beforechange` entry keeps "the same `when` text". In input, number and textarea it changed from "before the `input` that announces it" to "before the `input` or `change` that announces it". kit/components/text/text.js:32-35 and :554-555 support the new text. builder.
  19. note. Transition leftovers, all harmless: scripts/lib.mjs:197 and :258 still branch on a string state; scripts/check.mjs:1375 reads `m.notes ?? []`. Nothing else reads `level` or `notes` on a component manifest except check.mjs:966, which refuses them. `defineComponent` now also accepts `PrivateManifest`, so the type no longer rejects an old-shaped component manifest; only the check does. builder.
  20. note. `<ui-checkbox name="t">I agree to the <a href="/t">terms</a></ui-checkbox>` is an `accepts` error, while the checkbox's `use` gives "accept the terms" as its first case. That is THE TABLE's row (text, icon); the planner or the user may want to revisit it.

  The nine answers, each confirmed
  - Stack `row` note: live, row 10px, row with gap="group" 10px, row with gap="field" 5px.
  - Field layout="auto": follows an inline and a hidden group in three engines; `field.layout = 'auto'` removes the attribute.
  - Field group's effect: inline outer with stacked inner stays inline; wording in finding 7.
  - Tier `product`: inside brand the font size stays 18px and --tier is 1; content inside brand is 20px.
  - Two option reach strings: applied; one condition in finding 11.
  - `does` strings: none ends in a period, the join's is reworded, and the catalog adds the period.
  - Card: a link in the description passes and a ui-button there is an error; the `dialog` note matches kit/recipes/dialog (dialog.dialog, the card's dialog values).
  - Field accepts a group: a radio group, a join or a stack in a field passes.

  The close, each confirmed
  - Required fields: `level`, `notes: []`, a bare-string state, or a missing `use`, `status`, `effects`, `behaviour`, `examples`, `counterExamples`, prop role or valueNote each turn `kit/<id>: the manifest holds to the schema` red on a real manifest.
  - New fixture rows: removing the `states`, `kinds`, `use` or unknown-key rule from `schemaProblems` turns the fixture line red.
  - Named rules: dropping `nests-small-controls` from input, or adding a made-up id to `RULES`, turns the named-rule line red.
  - Three cases on the real catalog: a button in a button is `accepts` directly, through `span`, and through `div > span > b`; a card in a field is advice; an option outside a list is `within`. Letting the button accept `action`, the field accept `surface`, or dropping the option's `within` each turns the line red. Through a kit wrapper (`ui-stack`) a button in a button is advice only, which is outside the stated case.
  - Recipe example: a nested button or a bad enum in the dialog's example turns the line red.
  - Pages: a nested button in jig/jig.src.html or an unnamed slider in demo/index.html turns the pages line red.
  - kit/catalog.md is generated and current; any manifest edit turns "is current" red; it holds no `behaviour`. The only stray is the pointer in finding 10.
  - `exports["./catalog.json"]` resolves (0.31.0, 18 components).
  - Q12 is in docs/STATE.md:92.

LEARNING  none

UNPROVEN  - The full `npm run check`: the motion and GC lines and every other test file did not run.
          - Finding 18's new text was not driven: no composition or cut was run to see a `change` announce a value with no `input`.
          - Opening the select with Up, Home, End or a letter: the list opened, but which option is active was not read (select.js:38-39 says first, last, first match).
          - Names are read from the DOM only: in a ui-field the slider, select and radio group get `aria-labelledby` pointing at the label; no accessibility tree was read.
          - The `checked` reach by property, setChecked() and toggle() was run in Chromium only.
          - `use` sentences and value notes are guidance; only the ones with a behaviour claim were tested.
          - reportValidity() marking user-invalid was not run; only checkValidity().
```

