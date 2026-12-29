// @ts-check
/**
 * <ui-button variant="primary" type="submit"><ui-icon name="plus"></ui-icon>Save</ui-button>
 * The element is the button: it has the button role, a tab stop, and Enter and Space activate it.
 * Its children are the label and any <ui-icon>, in the order written. With an icon and no text it is an icon
 * button: give it aria-label. A toggle button: set aria-pressed on it.
 * Geometry (button.css, D85, D86): H tall; an end that holds an icon is a cell square at its own height (H at md, one slot at sm, L-114), an empty end two margins at md (D256) and half its height at sm, never more than at md, the label one line of inline content between.
 * CSS cannot see a text node, so the element marks which edge an icon holds: :state(icon-start) when the first child in its
 * row (text that is not white space, or an element in flow) is a ui-icon, :state(icon-end) when the last is (the submit part
 * aside). That end is a cell. :state(icon-only) is set when the row is exactly one ui-icon (a second icon that is hidden or out of
 * flow does not count, as no selector can see it). core/fit.js marks it again at once when its children change, and in the next frame
 * after it or a child element changes size or crosses it (`settled` covers that frame): a style that hides a child does, and one that
 * takes it out of flow as a visually hidden box. A child placed out of flow at its own size, in a button whose width is set, changes no
 * size, so it is not seen until the next change.
 * size="sm" is a nested control: one slot tall, to sit inside an input.
 * type="submit" keeps a hidden native submit button as a part, so the form has a default button for Enter in a
 * text field and a real submitter. The part carries the element's `form` attribute, so a button outside its form, joined to it by
 * that attribute, submits it with the part as the submitter and its name and value in the data; it follows the attribute.
 */
import { UIFormElement } from '../../core/form.js';
import { fit } from '../../core/fit.js';
import { press, tabStop } from '../shared.js';

export class UIButton extends UIFormElement {
  static role = 'button';
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js): `press` activates it and changes no value, so there is no `key`. */
  static agent = Object.freeze({ component: 'button', state: Object.freeze(['disabled']), actions: Object.freeze(['press']) });
  static props = {
    variant: { type: String, values: ['default', 'primary', 'quiet', 'text'], default: 'default' },
    type: { type: String, values: ['button', 'submit', 'reset'], default: 'button' },
    size: { type: String, values: ['md', 'sm'], default: 'md' },
  };
  static resets = [];
  static parts = { submit: { tag: 'button', at: /** @type {const} */ ('end'), attrs: { type: 'submit', hidden: '', tabindex: '-1', 'aria-hidden': 'true' } } };

  formValue() { return null; }
  problem() { return null; }

  /** The native submit button inside, if there is one. @returns {HTMLButtonElement | null} */
  get #submit() { return this.querySelector(':scope > [data-part="submit"]'); }

  /** Gives the part the element's `form` attribute, or takes it away, so the part's form is the element's. Writes only when it differs. */
  #own() {
    const part = this.#submit, to = this.getAttribute('form');
    if (!part || part.getAttribute('form') === to) return;
    if (to === null) part.removeAttribute('form'); else part.setAttribute('form', to);
  }

  /** An action: activates the button as a click does (a submit button submits, a reset button resets). @returns {boolean} False if it is disabled. */
  press() {
    if (this.isDisabled) return false;
    this.click();
    return true;
  }

  connected() {
    this.use(press, { disabled: () => this.isDisabled });
    this.effect(() => tabStop(this, this.isDisabled));
    // The part exists while the type is submit. When the type changes it stops being a submit button.
    this.effect(() => {
      const submits = this.type === 'submit';
      const part = submits ? /** @type {HTMLButtonElement} */ (this.ensurePart('submit')) : this.#submit;
      if (!part) return;
      part.type = submits ? 'submit' : 'button';
      part.name = this.name;
      part.value = this.value;
      part.disabled = this.isDisabled;
      this.#own();
    });
    // The element's form attribute, written or changed later: the part follows it.
    // One observer for every button of the root, as text-field's controls share one (core/element.js, `shared`); each takes its own records.
    this.observe(this.getRootNode(), { subtree: true, attributes: true, attributeFilter: ['form'] }, (records) => { if (records.some((r) => r.target === this)) this.#own(); }, { shared: true });
    // Which edge holds an icon: the first and last children in its row (text that is not white space, an element in flow; not the
    // submit part, a hidden element or one placed out of flow, such as a label a sidebar's rail hides). A style can take a child out
    // of the row with no change to the tree (a container query, an ancestor's class, a rule on aria-busy). That need not change the
    // button's size (a stretched button keeps its width), but it changes the child's: a display: none box is 0 by 0, a visually hidden
    // one 1px. core/fit.js decides the three states: at once when the children change, in the next frame when the button or a child
    // changes size or a child leaves or enters its box (an inline child has no size to report, so `inline`), and `settled` covers that
    // frame. A child made absolute at its own size in a button of set width resizes nothing and is not seen until the next change.
    this.use(fit, {
      box: false,
      inline: true,
      observe: () => [...this.children].filter((c) => c !== this.#submit),
      read: () => {
        // The stylesheet pins the last icon (position: absolute) while the private :state(pinned) is on, so what the page placed is read
        // with that state off: an absolute child is then the page's, whatever its box, and the read never depends on a length a state
        // sets (a page's transition on the padding, its own padding or icon width would make the verdict flip every frame). Style only,
        // no layout, and the state goes back before the function returns. The public :state(icon-end) is never touched by a read, so a
        // page's animation keyed to it is not restarted by a re-mark; it is written only when the verdict changes.
        const pinned = this.matches(':state(pinned)');
        if (pinned) this.state('pinned', false);
        try {
          const nodes = [...this.childNodes].filter((n) => {
            // White space here is what HTML collapses (space, tab, line feeds, form feed); a non-breaking space is drawn, so it is content.
            if (n.nodeType === Node.TEXT_NODE) return /[^ \t\n\r\f]/.test(n.nodeValue ?? '');
            if (n.nodeType !== Node.ELEMENT_NODE || n === this.#submit) return false;
            const s = getComputedStyle(/** @type {Element} */ (n));
            return s.display !== 'none' && s.position !== 'absolute' && s.position !== 'fixed';
          });
          const icon = (/** @type {Node | undefined} */ n) => n?.nodeType === Node.ELEMENT_NODE && /** @type {Element} */ (n).localName === 'ui-icon';
          // The row is one icon and nothing else (a second icon hidden or out of flow does not count): the icon alone, a square (L-213).
          return { start: icon(nodes[0]), end: icon(nodes[nodes.length - 1]), only: nodes.length === 1 && icon(nodes[0]) };
        } finally { if (pinned) this.state('pinned', true); }
      },
      write: (/** @type {{ start: boolean, end: boolean, only: boolean }} */ v) => {
        this.state('icon-start', v.start);
        this.state('icon-end', v.end);
        this.state('pinned', v.end);
        this.state('icon-only', v.only);
      },
    });
    // A disabled button is silent: nobody else hears its click.
    this.listen(this, 'click', (/** @type {Event} */ event) => {
      if (this.isDisabled && event.target !== this.#submit) { event.stopImmediatePropagation(); event.preventDefault(); }
    }, { capture: true });
    this.listen(this, 'click', (/** @type {Event} */ event) => {
      // A click on the part is the platform submitting already: Enter in a text field clicks the default button.
      if (event.target === this.#submit || this.isDisabled || !this.form) return;
      if (this.type === 'submit') {
        this.#own();
        const part = this.#submit;
        // The part is the submitter when the form owns it; otherwise the form is submitted with no submitter rather than throwing.
        HTMLFormElement.prototype.requestSubmit.call(this.form, part && part.form === this.form ? part : undefined);
      }
      else if (this.type === 'reset') HTMLFormElement.prototype.reset.call(this.form);
    });
  }
}
