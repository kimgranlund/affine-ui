# L-522: plan

Status: record.

**Fault.** `ui-field` shows a message only from its control's own validity, once the person was told at run time. A page that knows the value is refused (the server: the address is taken), and a design that draws that state, have no way to say it: `help` draws as plain help, and `aria-invalid` on a kit control draws nothing.

**Approach.** An `error` attribute on `ui-field`, a string. Set, it shows in the help part's place in the critical colour, the field is `:state(invalid)`, and the control draws and announces itself as invalid. The control's validity, its value and the form's submit do not change: the page owns the message and takes it away.
The control learns it through `UIFormElement.markInvalid(on)` (core/form.js), since `:state(user-invalid)` and `ariaInvalid` are the base's and nine stylesheets read them; `drawsInvalid` is `showsInvalid` or the mark. A native control, or a form-associated one without `markInvalid`, gets `aria-invalid`, unless the author wrote one.
The control's own message, once the person was told, comes before `error`: it is about the value as it is now.

Not chosen: `setCustomValidity` from the field. It would block the submit that asks the server again, and overwrite the page's own custom message.

**Steps.** 1. Tests red first in Chromium. 2. form.js, text-field.js, field. 3. The stand-in before the script. 4. Compose's `setPatch` example, which still teaches `invalid: true`. 5. Records (D240).
