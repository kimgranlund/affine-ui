// @ts-check
/**
 * form.js: UIFormElement, the base of everything that takes part in a form: fields, toggles, buttons.
 * It imports signals.js and element.js.
 *
 * It is a form-associated custom element, so the platform does the work: the value is submitted under `name`,
 * a <fieldset disabled> disables it, a form reset restores it, <label for> names it, :invalid and
 * form.checkValidity() see it. A subclass overrides up to three small methods:
 *
 *   formValue()   what the form submits: a string, a File, FormData, or null for nothing. Default: this.value.
 *   problem()     why the value is not valid, or null. Default: required and empty.
 *   restore(v)    put back a value the browser kept across a navigation. Default: this.value = v.
 *
 * A `change` marks the element as told only when the element itself fired it, not a control nested in it.
 * Its messages are phrases (locale.js): `validationMessage` is English unless a page's table for the nearest `lang`
 * says otherwise, and follows a change of that table while the field is invalid (the setup effect publishes again).
 * States for styling: :state(disabled), :state(invalid), :state(user-invalid) (invalid, and the user has been told; or marked).
 * markInvalid(true) draws and announces the control as invalid whatever its value, for a message the page knows and the control
 * cannot (ui-field's `error`): validity, the value and the form's submit do not change.
 */
import { signal, untracked } from './signals.js';
import { UIElement } from './element.js';

/** @typedef {{ flags: ValidityStateFlags, message: string, anchor?: HTMLElement }} Problem */

export class UIFormElement extends UIElement {
  static formAssociated = true;
  /** @type {Record<string, import('./element.js').PropDeclaration>} */
  static props = {
    name: String,
    value: String,
    disabled: Boolean,
    required: Boolean,
  };
  /** @type {string[]} The props a form reset puts back to what they held at the first connect. */
  static resets = ['value'];
  /** The one message of the base: a required field with nothing in it (locale.js; a subclass adds its own). */
  /** @type {Record<string, import('./locale.js').PhraseDeclaration>} */
  static phrases = { fillIn: 'Please fill in this field.' };

  #disabledByForm = signal(false);
  #invalid = signal(false);
  #told = signal(false);
  #marked = signal(false);
  #custom = signal('');
  /** @type {Record<string, unknown> | null} */
  #first = null;

  /** True when the element's own `disabled` is set, or a fieldset above it is disabled. */
  get isDisabled() { return /** @type {any} */ (this).disabled || this.#disabledByForm.value; }
  /** True once the value is invalid and the user is due to hear about it: after a change, or a failed submit. */
  get showsInvalid() { return this.#told.value && this.#invalid.value; }
  /** True while the control draws as invalid: it shows its own problem, or markInvalid marked it. */
  get drawsInvalid() { return this.showsInvalid || this.#marked.value; }

  get form() { return this.internals.form; }
  get labels() { return this.internals.labels; }
  get validity() { return this.internals.validity; }
  get validationMessage() { return this.internals.validationMessage; }
  get willValidate() { return this.internals.willValidate; }
  checkValidity() { return this.internals.checkValidity(); }
  reportValidity() { return this.internals.reportValidity(); }
  /** Like the native method: a message makes the element invalid, an empty string clears it. @param {string} message */
  setCustomValidity(message) { this.#custom.value = message; this.publish(); }

  /** @returns {string | File | FormData | null} */
  formValue() { return /** @type {any} */ (this).value; }

  /** @returns {Problem | null} */
  problem() {
    const self = /** @type {any} */ (this);
    return self.required && !this.formValue() ? { flags: { valueMissing: true }, message: this.phrase('fillIn') } : null;
  }

  /** @param {string | File | FormData | null} state */
  restore(state) { if (typeof state === 'string') /** @type {any} */ (this).value = state; }

  /** Writes the form value and the validity now. A prop change does this by itself; call it after changing anything else formValue() or problem() reads. */
  publish() {
    const problem = this.#custom.peek() ? { flags: { customError: true }, message: this.#custom.peek() } : this.problem();
    this.internals.setFormValue(this.formValue());
    if (problem) this.internals.setValidity(problem.flags, problem.message, /** @type {any} */ (problem).anchor);
    else this.internals.setValidity({});
    this.#invalid.value = !!problem;
  }

  /** Submits or resets the owning form the way a native button would. @param {'submit' | 'reset'} [how] */
  submit(how = 'submit') {
    if (how === 'reset') this.form?.reset(); else this.form?.requestSubmit();
  }

  /** Marks the control as touched, so an invalid value starts to show. Call it when the user commits a value. */
  touch() { this.#told.value = true; }

  /** Draws and announces the control as invalid, or stops: the field around it has an error of its own. Validity does not change. @param {boolean} on */
  markInvalid(on) { this.#marked.value = on; }

  /** @param {string} name @param {unknown} value @param {unknown} before */
  changed(name, value, before) {
    super.changed(name, value, before);
    this.publish();
  }

  setup() {
    const self = /** @type {any} */ (this);
    const resets = /** @type {typeof UIFormElement} */ (this.constructor).resets;
    this.#first ??= Object.fromEntries(resets.map((name) => [name, self[name]]));
    // Only its own change marks it: a nested control's (a switch inside an input) bubbles past.
    this.listen(this, 'change', (/** @type {Event} */ event) => { if (event.target === this) this.touch(); });
    this.listen(this, 'invalid', () => this.touch());
    this.effect(() => {
      const disabled = this.isDisabled;
      this.internals.ariaDisabled = disabled ? 'true' : null;
      this.state('disabled', disabled);
    });
    this.effect(() => {
      this.state('invalid', this.#invalid.value);
      this.state('user-invalid', this.drawsInvalid);
      this.internals.ariaInvalid = this.drawsInvalid ? 'true' : null;
    });
    // A change of the locale rewrites the message the field already holds; the first run is setup's own publish below.
    let first = true;
    this.effect(() => {
      this.locale.value;
      if (first) { first = false; return; }
      untracked(() => this.publish());
    });
    this.publish();
  }

  /** @param {boolean} disabled */
  formDisabledCallback(disabled) { this.#disabledByForm.value = disabled; }

  formResetCallback() {
    const self = /** @type {any} */ (this);
    for (const [name, value] of Object.entries(this.#first ?? {})) self[name] = value;
    this.#told.value = false;
    this.publish();
  }

  /** @param {string | File | FormData | null} state */
  formStateRestoreCallback(state) { this.restore(state); }
}
