# L-234 result: Locale P8, validation messages of the base controls

Status: record.

Built: the messages of `UIFormElement`, `UITextElement`, `ui-input`, `ui-number` and the toggles are phrases: `fillIn` (on `UIFormElement`), `tooShort` and `tooLong` ("{min}" / "{max}" and "{count}", on `UITextElement`), `emailMismatch`, `urlMismatch`, `patternMismatch` (`ui-input`), `numberBad`, `numberUnder` "{min}", `numberOver` "{max}" (`ui-number`), `turnOn` (`UIToggleElement`). `UIFormElement.setup` has an effect that follows `this.locale` and calls `publish()` again (untracked), so a table change while a field is invalid rewrites `validationMessage`; the first run is skipped, since setup publishes itself. The 15 manifests whose class reaches `UIFormElement` gained `consumes: ["LocaleContext"]` and list the phrases of their class chain (the check holds the manifest to the chain): button, checkbox, checkbox-group, combobox, date-picker, input, listbox, number, otp, radio-group, select, slider, switch, textarea, upload. The unchanged messages of the list and date controls (P9) stay literal.

Tests: `kit/test/validation-messages.test.js` (in `suite.js` after `locale`), four tests on 11 invalid fields through `<ui-locale>`: today's English under `lang="fr"` with no table; French with params; a live table edit, a second edit and an empty table (English back); a valid field stays valid and a custom message is kept.
Reds, each in three engines (or Chromium and Firefox shown in the first lines of the run, WebKit's the same): the effect's publish removed (live test red, the first two green: this is the "red before" the plan names, since today `publish()` runs only from `changed()`); a phrase's English text changed in `ui-number` and the toggle's `turnOn` put back to a literal (the first two tests red).
Runs: the step's ids (`--only validation-messages,input,number,textarea,checkbox,switch,radio-group,button,slider,select,field,pattern-form,locale`) 1,166 passes; `combobox,date-picker,listbox,otp,checkbox-group,upload,text-field` 1,157; `--static` 515. The brief's `form` is not a test name (`pattern-form` is used).

Picks, not confirmed:
- `fillIn` sits on `UIFormElement`, so every form manifest lists it, though listbox, select, combobox's required message and upload keep their own literal (P9) and never say it.
- `tooShort` and `tooLong` sit on `UITextElement`, so combobox, date-picker and otp list them though they do not use them.
- The phrases carry no `note` and no `params` beyond the holes.
- The effect reads `locale.value` only: a `lang` change after connect is not followed (D130).

Left: the manifests' `behaviour` sentences say nothing yet of translated messages; a custom message (`setCustomValidity`) is never translated. Not looked at on screen.
