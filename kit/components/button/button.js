// @ts-check
/**
 * <ui-button variant="primary" type="submit"><ui-icon name="plus"></ui-icon>Save</ui-button>
 * The element is the button: it has the button role, a tab stop, and Enter and Space activate it.
 * Its children are the label and any <ui-icon>, in the order written. With an icon and no text it is an icon
 * button: give it aria-label. A toggle button: set aria-pressed on it.
 * Geometry: H tall. An icon box sits one margin from the outer edge, label text two margins.
 * CSS cannot see a text node, so the element marks which edge an icon holds: :state(icon-start) when the first child in its
 * row (text that is not white space, or an element in flow) is a ui-icon, :state(icon-end) when the last is (the submit part
 * aside). That edge pads one margin less. It marks again when its children change and when it is resized.
 * size="sm" is a nested control: one slot tall, to sit inside an input.
 * type="submit" keeps a hidden native submit button as a part, so the form has a default button for Enter in a
 * text field and a real submitter.
 */
import { UIFormElement } from '../../core/form.js';
import { press, tabStop } from '../shared.js';

export class UIButton extends UIFormElement {
  static role = 'button';
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js): `press` activates it and changes no value, so there is no `key`. */
  static agent = Object.freeze({ component: 'button', state: Object.freeze(['disabled']), actions: Object.freeze(['press']) });
  static props = {
    variant: { type: String, values: ['default', 'primary', 'quiet'], default: 'default' },
    type: { type: String, values: ['button', 'submit', 'reset'], default: 'button' },
    size: { type: String, values: ['md', 'sm'], default: 'md' },
  };
  static resets = [];
  static parts = { submit: { tag: 'button', at: /** @type {const} */ ('end'), attrs: { type: 'submit', hidden: '', tabindex: '-1', 'aria-hidden': 'true' } } };

  formValue() { return null; }
  problem() { return null; }

  /** The native submit button inside, if there is one. @returns {HTMLButtonElement | null} */
  get #submit() { return this.querySelector(':scope > [data-part="submit"]'); }

  /** An action: activates the button as a click does (a submit button submits, a reset button resets). @returns {boolean} False if it is disabled. */
  press() {
    if (this.isDisabled) return false;
    this.click();
    return true;
  }

  connected() {
    const self = /** @type {any} */ (this);
    this.use(press, { disabled: () => this.isDisabled });
    this.effect(() => tabStop(this, this.isDisabled));
    // The part exists while the type is submit. When the type changes it stops being a submit button.
    this.effect(() => {
      const submits = self.type === 'submit';
      const part = submits ? /** @type {HTMLButtonElement} */ (this.ensurePart('submit')) : this.#submit;
      if (!part) return;
      part.type = submits ? 'submit' : 'button';
      part.name = self.name;
      part.value = self.value;
      part.disabled = this.isDisabled;
    });
    // Which edge holds an icon: the first and last children in its row (text that is not white space, an element in flow; not the
    // submit part, a hidden element or one placed out of flow, such as a label a sidebar's rail hides). A style can take a child out
    // of the row with no change to the tree (a container query), and that changes the button's size, so a resize marks again.
    this.use(() => {
      const inRow = (/** @type {ChildNode} */ n) => {
        if (n.nodeType === Node.TEXT_NODE) return /\S/.test(n.nodeValue ?? '');
        if (n.nodeType !== Node.ELEMENT_NODE || n === this.#submit) return false;
        const s = getComputedStyle(/** @type {Element} */ (n));
        return s.display !== 'none' && s.position !== 'absolute' && s.position !== 'fixed';
      };
      const mark = () => {
        const nodes = [...this.childNodes].filter(inRow);
        const icon = (/** @type {Node | undefined} */ n) => n?.nodeType === Node.ELEMENT_NODE && /** @type {Element} */ (n).localName === 'ui-icon';
        this.state('icon-start', icon(nodes[0]));
        this.state('icon-end', icon(nodes[nodes.length - 1]));
      };
      mark();
      const observer = new MutationObserver(mark);
      observer.observe(this, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
      // Marked in the next frame, not in the observer's callback: the mark changes the padding, which would resize the box inside the callback (a ResizeObserver loop error).
      const resize = new ResizeObserver(() => requestAnimationFrame(() => { if (this.isConnected) mark(); }));
      resize.observe(this);
      return () => { observer.disconnect(); resize.disconnect(); };
    });
    // A disabled button is silent: nobody else hears its click.
    this.listen(this, 'click', (/** @type {Event} */ event) => {
      if (this.isDisabled && event.target !== this.#submit) { event.stopImmediatePropagation(); event.preventDefault(); }
    }, { capture: true });
    this.listen(this, 'click', (/** @type {Event} */ event) => {
      // A click on the part is the platform submitting already: Enter in a text field clicks the default button.
      if (event.target === this.#submit || this.isDisabled || !this.form) return;
      if (self.type === 'submit') HTMLFormElement.prototype.requestSubmit.call(this.form, this.#submit);
      else if (self.type === 'reset') HTMLFormElement.prototype.reset.call(this.form);
    });
  }
}
