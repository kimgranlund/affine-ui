# L-404: K8 for button's invalid and the affix states

Status: done.

- K8 (`scripts/check/kit.mjs`) follows a component's base chain (UITextElement and UIToggleElement are UIFormElements), so a text control or a toggle now also owes UIFormElement's states.
- A state only some subclasses take has a `when`, read from the subclass's class source, comments stripped: `invalid` and `user-invalid` (form.js) unless the class's `problem()` is a bare `return null` (ui-button); `affix-start` and `affix-end` (text-field.js) where the class sets `static ends = true` (input, number, combobox). Each name is grounded in its base's source, as before.
- Red first on the real manifests: `user-invalid` deleted from checkbox (the old table, keyed on the direct base, passed it) and `affix-end` from number each gave a K8 FAIL. Mutation: the `static ends` test never matching turned the fixtures line red ("an ends class without its affix states"). Fixtures: 11 cases.
- Stated, not changed: ui-button still reaches `:state(invalid)` through a page's `setCustomValidity`, as a native submit button does; its manifest does not list the state.
