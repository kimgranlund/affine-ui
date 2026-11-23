# Lane 2 manifest-pilot, S2 (the pilot): result

**Built.** `kit/components/button/button.manifest.ts` on the schema; no other file touched (button.js and button.css untouched, nothing built, no git). Stopped before S3.

**Copy this shape.** Field order is the order of `ComponentManifest` in `kit/manifest.ts`: `id, tag, class, base, file, css, kinds, summary, use, avoid, status, props, children, (within), effects, events, states, provides, consumes, tokens, colors, properties, a11y, example, examples, rules, counterExamples, behaviour`. `level` is deleted (kinds holds it); `notes` becomes `behaviour`, the same strings in the same order.
- `kinds`: THE TABLE's row. `form-control` exactly when the base is a form base.
- Props: keep `note` unless it is false (fix it: the button's `disabled` note said the property is true under a disabled fieldset; it stays false, `isDisabled` is true); append `role`; a prop with no effect says so (`required`: "No effect on a button: it holds no value."). `effects: []` and `rules: []` are written even when empty.
- **Value notes: when to pick it first, then, only if it helps, what it does in a clause** (the orchestrator's pick, 2026-11-22). Keyed by exactly the enum's `values`. A note that only describes the look gives a model no reason to choose. Button: primary "The one main action of a form, card or dialog; at most one per group: the accent ground and border."; quiet "A secondary action that should not draw the eye, or an icon-only tool: no ground and no border."; sm "Inside another control or a dense toolbar: a nested control, one slot tall." The "what it does" clause must be true of the code: check it in the class (submit: `event.submitter` is the hidden native part, not the element).
- `children`: keep `what` verbatim; add `accepts`/`count` from THE TABLE. A part THE TABLE gives only "by element" gets no `accepts`.
- `states`: `{ name, means, reach }`. For `disabled` on a form base, reach is "the disabled attribute, or a disabled fieldset above".
- `avoid.instead` is copied character for character from an option's `use` in `kit/choices.ts` (`a native <a href>`).
- `rules[].text`: the sentence already in the manifest that states the rule (here the part "" `what`'s last sentence).
- Counter-example: `{ title, markup, breaks, fix }`, `fix` = `markup` with the one change (`aria-label="Delete"` added). Both run as documents: give the markup everything else it needs (a required prop, text), or a second id joins.
- `examples`: state variants, each the smallest markup showing one thing.

**How the prose was sourced** (review only, so each claim has a source today):
- `use`: the `click` choice's when plus `type="reset"` (button.js resets). `avoid.why`: `static role = 'button'` and the click handlers in button.js (fires click, submits or resets, nothing else).
- The "what it does" clauses: button.css (variant), button.js and the submit part's `what` (type: submit and reset texts as given by the orchestrator), the prop note and `--control-height` (size).
- **Guidance, not read from the code** (review these first): every when-to-pick clause. variant default "Any action that is not the main one, beside a primary or alone"; primary "The one main action of a form, card or dialog; at most one per group"; quiet "A secondary action that should not draw the eye, or an icon-only tool"; type button "An action a script handles (open, toggle, delete)"; submit "The action that sends a form"; reset "Putting a form back to its starting values"; size md "A button on its own, in a row of controls or a form"; sm "Inside another control or a dense toolbar"; and `use`, `avoid.why`.
- `disabled.means`: the click event's "a disabled button fires none", the capture listener, the disabled opacity. I dropped "loses its tab stop": `tabStop` keeps an author's tabindex, so it is not always true.

**Proofs** (rerun after the review fixes, same result). `node scripts/check.mjs --only button`: `kit/button: the manifest holds to the schema`, `kit/button: its examples pass the validator and each counter-example fails for its rule alone`, and `ui-button examples run` in chromium, firefox and webkit all pass (as do the button's props, headless and suite lines). Advice line: `17 manifests are not on the schema yet: icon, field, …, tier`. `npm run check:static`: 2 failed, exactly `kit/catalog.json is current` and `kit/catalog.md is current`.
Breaks (static, `--only button`), each red, then restored, with `cmp` against a copy: the fix without `aria-label` (examples line: the fix fails `icon-only-needs-name`); kind `button` (schema line: not one of KINDS); valueNotes key `xs` for `sm` (schema line: valueNotes and values differ); `size="xl"` in the counter-example (examples line: `enum-value, icon-only-needs-name, not icon-only-needs-name alone`); `disabled` without `role` (schema: no role); `instead: "a link"` (schema: the use of no option).

**Where I left the plan.** `use` adds "reset" to the plan's example sentence, since `type="reset"` exists. First pass wrote look-only value notes; after review they lead with when to pick (above). The pressed look of quiet is not in its valueNote (it is in `properties`).

**What fought me.** Nothing in the validator. `--only` still runs every static line, so a break shows on its own line among 17 legacy passes; grep for `kit/<id>`.
