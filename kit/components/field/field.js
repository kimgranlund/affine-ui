// @ts-check
/**
 * <ui-field label="Work email" help="We only use it to sign you in.">
 *   <ui-input><input data-part="input" name="email" type="email" required></ui-input>
 * </ui-field>
 * A label, a control and its help text. The element creates the label (data-part="label") and the help
 * (data-part="help") from its attributes, before and after what the author wrote; an author may write either
 * part instead. It wires them to the control inside: the label names it, the help describes it, and while the
 * control is invalid and the user is due to be told, the help shows the control's own message.
 * The control is found by what it is: the first native input (not hidden), select or textarea inside, or the first
 * form-associated element that is not a ui-button (ui-checkbox, ui-switch, ui-radio-group, a kit text control).
 * layout puts the label above the control (stacked), beside it (inline) or out of sight (hidden: it still names
 * the control). Left at auto, a field takes the layout of the ui-field-group around it; field.css does that.
 */
import { UIElement, define, signal } from '../../core/index.js';

const CONTROL = 'input:not([type="hidden"]), select, textarea';
const NATIVE = 'input, select, textarea';
let serial = 0;

/**
 * One wait per tag name that is not defined yet, shared by every field that has such a child. A promise from whenDefined cannot be cancelled, so its
 * reaction closes over the tag name and this map only; the fields are held by WeakRef and a removed field can be collected while the wait is pending.
 * @type {Map<string, Set<WeakRef<UIField>>>}
 */
const pending = new Map();

/** @param {string} tag @param {WeakRef<UIField>} ref */
function watch(tag, ref) {
  let fields = pending.get(tag);
  if (fields) { for (const r of fields) if (!r.deref()) fields.delete(r); fields.add(ref); return; }
  pending.set(tag, new Set([ref]));
  customElements.whenDefined(tag).then(() => settle(tag), () => { pending.delete(tag); });
}

/** The tag is defined: tell each field that is still in a document to look again. @param {string} tag */
function settle(tag) {
  const fields = pending.get(tag);
  pending.delete(tag);
  for (const ref of fields ?? []) { const field = ref.deref(); if (field?.isConnected) field.recheck(); }
}

/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };

export class UIField extends UIElement {
  static props = { label: String, help: String, layout: { type: String, values: ['auto', 'stacked', 'inline', 'hidden'], default: 'auto' } };
  static parts = {
    label: { tag: 'label', at: /** @type {const} */ ('start') },
    help: { tag: 'div', at: /** @type {const} */ ('end'), attrs: { 'aria-live': 'polite' } },
  };

  /** Bumped by anything that may have changed the control or its validity. */
  #tick = signal(0);
  #ref = new WeakRef(this);
  /** @type {WeakMap<Element, string>} What an author's help part said before an error replaced it. */
  #said = new WeakMap();

  /** The control this field belongs to, and not one in a field nested inside it. @returns {any} */
  get control() {
    const own = (/** @type {Element} */ el) => el.closest(this.localName) === this;
    for (const el of this.querySelectorAll('*')) {
      const face = el.localName.includes('-') && /** @type {any} */ (el.constructor).formAssociated === true && el.localName !== 'ui-button';
      if ((face || el.matches(CONTROL)) && own(el)) return el;
    }
    return null;
  }

  /** Look for the control again: a tag that was not defined has been. Called by the shared wait, only on a connected field. */
  recheck() { this.#tick.value++; }

  /** @param {Element} el */
  #id(el) { if (!el.id) el.id = `ui-field-${++serial}`; return el.id; }

  /** The message to show, or '' while the control is valid or the user has not been told yet. @param {any} control */
  #error(control) {
    if (!control) return '';
    const told = control.matches(NATIVE) ? control.matches(':user-invalid') : !!control.showsInvalid;
    return told ? control.validationMessage || '' : '';
  }

  connected() {
    const self = /** @type {any} */ (this);
    const later = () => queueMicrotask(() => { this.#tick.value++; });
    for (const type of ['input', 'change', 'focusout']) this.listen(this, type, later);
    this.listen(this, 'invalid', later, { capture: true });
    this.listen(this.ownerDocument, 'reset', later, { capture: true });
    const observer = new MutationObserver(later);
    observer.observe(this, { childList: true, subtree: true });
    this.effect(() => () => observer.disconnect());

    // A control is known by its class, so a custom element still waiting for its definition is not found yet: when it is defined and upgraded, look again.
    this.effect(() => {
      this.#tick.value;
      for (const el of this.querySelectorAll(':not(:defined)')) {
        if (el.localName.includes('-')) watch(el.localName, this.#ref);
      }
      const control = this.control;
      const text = self.label;
      const label = text ? this.ensurePart('label') : this.querySelector(':scope > [data-part="label"]');
      if (text && label) { if (label.textContent !== text) label.textContent = text; label.hidden = false; }
      else if (label?.hasAttribute('data-created')) /** @type {HTMLElement} */ (label).hidden = true;

      const error = this.#error(control);
      const said = error || self.help;
      const help = said ? this.ensurePart('help') : this.querySelector(':scope > [data-part="help"]');
      if (help) {
        if (!help.hasAttribute('data-created') && !this.#said.has(help)) this.#said.set(help, help.textContent ?? '');
        const own = help.hasAttribute('data-created') ? self.help : this.#said.get(help) ?? '';
        const next = error || own;
        if (help.textContent !== next) help.textContent = next;
        help.hidden = !next;
      }
      this.state('invalid', !!error);

      if (!control) return;
      if (label && !label.hidden) {
        // The label's for follows the current control; one the author wrote that still points at an element inside the field stays.
        if (label instanceof HTMLLabelElement) {
          const target = label.htmlFor ? this.ownerDocument.getElementById(label.htmlFor) : null;
          if (!target || !this.contains(target)) label.htmlFor = this.#id(control);
        }
        // A label element names a native control by itself; a custom one is told who names it.
        if (!control.matches(NATIVE) && !control.hasAttribute('aria-label') && !control.hasAttribute('aria-labelledby')) put(control, 'aria-labelledby', this.#id(label));
      }
      if (help && !help.hidden) { if (!control.hasAttribute('aria-describedby')) put(control, 'aria-describedby', this.#id(help)); }
      else if (help && control.getAttribute('aria-describedby') === help.id) control.removeAttribute('aria-describedby');
    });
  }
}
define('ui-field', UIField);
