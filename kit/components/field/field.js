// @ts-check
/**
 * <ui-field label="Work email" help="We only use it to sign you in.">
 *   <ui-input name="email" type="email" required></ui-input>
 * </ui-field>
 * A label, a control and its help text. The element creates the label (data-part="label") and the help
 * (data-part="help") from its attributes, before and after what the author wrote; an author may write either
 * part instead. It wires them to the control inside: the label names it, the help describes it, and while the
 * control is invalid and the user is due to be told, the help shows the control's own message.
 * `error` is a message the page knows and the control cannot (the server's "That email is already taken"): it shows in the same
 * place from the start, and the control draws as invalid. It changes no validity and blocks no submit; the page takes it away.
 * The control's own message comes before it.
 * The author's words for one rule: <span data-part="message" data-match="valueMissing">Enter your work email</span>, a child of the field, never drawn itself. data-match is a key of the
 * control's ValidityState. Where the control's own message would show, the first of them in the document whose rule is broken is shown in its place (its text; an empty one is
 * passed over). `error` and a setCustomValidity() text come before the words; only a part with data-match="customError" speaks for a custom text, and it comes before `error` too.
 * The control is found by what it is: the first native input (not hidden), select or textarea inside, or the first
 * form-associated element that is not a ui-button (ui-checkbox, ui-switch, ui-radio-group, a kit text control).
 * layout puts the label above the control (stacked), beside it (inline) or out of sight (hidden: it still names
 * the control). Left at auto, a field takes the layout of the ui-field-group around it; field.css does that.
 * An inline field less than two label columns wide is `narrow` and drawn stacked: decided by core/fit.js, read with the state off.
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';
import { fit, lengths } from '../../core/fit.js';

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

/** @type {WeakMap<Element, Element>} The field that drew a control as invalid for its `error`. */
const markedBy = new WeakMap();

export class UIField extends UIElement {
  static props = { label: String, help: String, error: String, layout: { type: String, values: ['auto', 'stacked', 'inline', 'hidden'], default: 'auto' } };
  static parts = {
    label: { tag: 'label', at: /** @type {const} */ ('start') },
    help: { tag: 'div', at: /** @type {const} */ ('end'), attrs: { 'aria-live': 'polite' } },
  };

  /** Bumped by anything that may have changed the control or its validity. */
  #tick = signal(0);
  #ref = new WeakRef(this);
  /** @type {WeakMap<Element, string>} What an author's help part said before an error replaced it. */
  #said = new WeakMap();
  /** @type {WeakMap<Element, string>} The `for` this field last wrote on a label: only a `for` holding that value is the field's to change. */
  #wrote = new WeakMap();
  /** @type {{ el: Element, value: string } | null} The control this field gave an aria-labelledby, and what it gave. */
  #given = null;
  /** @type {any} The control this field drew as invalid for its `error`. */
  #marked = null;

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

  /** The author's words for a rule the control breaks, or null: while a custom message is set, only the part for customError speaks. @param {any} control @returns {{ text: string, custom: boolean } | null} */
  #words(control) {
    const broken = control.validity;
    for (const part of this.querySelectorAll(':scope > [data-part="message"][data-match]')) {
      const key = part.getAttribute('data-match') ?? '', text = (part.textContent ?? '').replace(/\s+/g, ' ').trim();
      if (text && broken?.[key] === true && (key === 'customError' || !broken.customError)) return { text, custom: key === 'customError' };
    }
    return null;
  }

  /** Draws one control as invalid for this field's `error`, and the one drawn before it, if another, as it was. @param {any} control The control, or null for none. */
  #mark(control) {
    const before = this.#marked;
    if (before === control) return;
    this.#marked = null;
    // A control moved to another field may be that field's already: only the last to mark it takes the mark off.
    if (before && markedBy.get(before) === this) {
      markedBy.delete(before);
      if (typeof before.markInvalid === 'function') before.markInvalid(false);
      else if (before.getAttribute('aria-invalid') === 'true') before.removeAttribute('aria-invalid');
    }
    if (!control) return;
    if (typeof control.markInvalid === 'function') control.markInvalid(true);
    else if (!control.hasAttribute('aria-invalid')) control.setAttribute('aria-invalid', 'true');
    else if (!markedBy.has(control)) return; // the author's own: not the field's to take away
    markedBy.set(control, this);
    this.#marked = control;
  }

  /** Less than two label columns wide, so the control would get less room than its label; read while it is drawn inline. More than a pixel less: a column set to half the field is a fraction off it.
   *  A box sized by its content (a popover, a row) may be that small with room to spare, so the private :state(asking) asks for a control as wide as the label, for the length of the read: a box that grows to give it is not narrow. */
  #narrow() {
    const s = getComputedStyle(this);
    const short = () => { const width = lengths(this)?.inside.width; return width !== undefined && 2 * parseFloat(s.gridTemplateColumns) - width > 1; };
    if (s.display !== 'grid' || !short()) return false;
    this.state('asking', true);
    try { return short(); } finally { this.state('asking', false); }
  }

  connected() {
    // Inline, by its own layout or a group's: only then is the field measured. Each group around it is heard, whichever sets the layout.
    const groups = signal(0);
    for (let g = this.parentElement?.closest('ui-field-group'); g; g = g.parentElement?.closest('ui-field-group')) this.observe(g, { attributes: true, attributeFilter: ['layout'] }, undefined, { count: groups, shared: true });
    const inline = this.computed(() => { groups.value; return this.layout === 'inline' || (this.layout === 'auto' && !!this.closest('ui-field-group[layout="inline"]')); });
    this.effect(() => {
      if (!inline.value) { this.state('narrow', false); return; }
      return fit(this, { neutral: () => this.state('narrow', false), read: () => this.#narrow(), write: (narrow) => this.state('narrow', narrow), mutations: { attributes: true, attributeFilter: ['style', 'class'] } });
    });
    const later = () => queueMicrotask(() => { this.#tick.value++; });
    for (const type of ['input', 'change', 'focusout']) this.listen(this, type, later);
    this.listen(this, 'invalid', later, { capture: true });
    this.listen(this.ownerDocument, 'reset', later, { capture: true });
    this.observe(this, { childList: true, subtree: true }, later);
    // The author's words changed, or their rule, or a child became such a part. Not the text typed in a control, nor the help this writes.
    this.observe(this, { subtree: true, characterData: true, attributes: true, attributeFilter: ['data-match', 'data-part'] }, (records) => {
      const ours = (/** @type {Node | null} */ n) => { while (n && n.parentNode !== this) n = n.parentNode; return n instanceof Element && n.getAttribute('data-part') === 'message'; };
      if (records.some((r) => (r.type === 'attributes' ? r.target.parentNode === this : ours(r.target)))) later();
    });

    // The connection's end: a control the page keeps when its field goes is not left drawn as invalid. A reconnect marks it again.
    this.effect(() => () => this.#mark(null));

    // The undefined elements this connection has waited for, once each. A defined tag can still hold one for a moment (the field connects before its children upgrade)
    // or for good (the upgrade threw): waiting again and again for the same one would never end.
    const waited = new WeakSet();
    // A control is known by its class, so a custom element still waiting for its definition is not found yet: when it is defined and upgraded, look again.
    this.effect(() => {
      this.#tick.value;
      for (const el of this.querySelectorAll(':not(:defined)')) {
        if (el.localName.includes('-') && !waited.has(el)) { waited.add(el); watch(el.localName, this.#ref); }
      }
      const control = this.control;
      const text = this.label;
      const label = text ? this.ensurePart('label') : /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="label"]'));
      if (text && label) { if (label.textContent !== text) label.textContent = text; label.hidden = false; }
      else if (label?.hasAttribute('data-created')) /** @type {HTMLElement} */ (label).hidden = true;

      // The control's own message, else the page's error; the author's words stand in for the first, and give way to the second.
      const own = this.#error(control), words = own ? this.#words(control) : null;
      const error = words ? (!words.custom && this.error) || words.text : own || this.error;
      this.#mark(this.error ? control : null);
      const said = error || this.help;
      const help = said ? this.ensurePart('help') : /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="help"]'));
      if (help) {
        if (!help.hasAttribute('data-created') && !this.#said.has(help)) this.#said.set(help, help.textContent ?? '');
        const plain = help.hasAttribute('data-created') ? this.help : this.#said.get(help) ?? '';
        const next = error || plain;
        if (help.textContent !== next) help.textContent = next;
        help.hidden = !next;
      }
      this.state('invalid', !!error);

      // A control the field named earlier, and no longer finds, loses the aria-labelledby the field gave it.
      const given = this.#given;
      if (given && given.el !== control) {
        if (given.el.getAttribute('aria-labelledby') === given.value) given.el.removeAttribute('aria-labelledby');
        this.#given = null;
      }
      if (!control) return;
      if (label && !label.hidden) {
        // The label's for follows the current control, but only a for the field wrote itself: an author's is never touched, wherever it points.
        if (label instanceof HTMLLabelElement) {
          const had = label.getAttribute('for');
          if (had === null || had === this.#wrote.get(label)) {
            const id = this.#id(control);
            if (had !== id) label.htmlFor = id;
            this.#wrote.set(label, id);
          }
        }
        // A label element names a native control by itself; a custom one is told who names it.
        if (!control.matches(NATIVE) && !control.hasAttribute('aria-label') && !control.hasAttribute('aria-labelledby')) {
          const value = this.#id(label);
          put(control, 'aria-labelledby', value);
          this.#given = { el: control, value };
        }
      }
      if (help && !help.hidden) { if (!control.hasAttribute('aria-describedby')) put(control, 'aria-describedby', this.#id(help)); }
      else if (help && control.getAttribute('aria-describedby') === help.id) control.removeAttribute('aria-describedby');
    });
  }
}
