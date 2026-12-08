// @ts-check
/**
 * <ui-button variant="primary" type="submit"><ui-icon name="plus"></ui-icon>Save</ui-button>
 * The element is the button: it has the button role, a tab stop, and Enter and Space activate it.
 * Its children are the label and any <ui-icon>, in the order written. With an icon and no text it is an icon
 * button: give it aria-label. A toggle button: set aria-pressed on it.
 * Geometry (button.css, D85, D86): H tall; an end that holds an icon is a cell square at its own height (H at md, one slot at sm, L-114), an empty end half the height, the label one line of inline content between.
 * CSS cannot see a text node, so the element marks which edge an icon holds: :state(icon-start) when the first child in its
 * row (text that is not white space, or an element in flow) is a ui-icon, :state(icon-end) when the last is (the submit part
 * aside). That end is a cell. :state(icon-only) is set when the row is exactly one ui-icon (a second icon that is hidden or out of
 * flow does not count, as no selector can see it). It marks again when its children change, and a frame after it or a child element
 * changes size: a style that hides a child does, and one that takes it out of flow as a visually hidden box. A child placed out of
 * flow at its own size, in a button whose width is set, changes no size, so it is not seen until the next change.
 * size="sm" is a nested control: one slot tall, to sit inside an input.
 * type="submit" keeps a hidden native submit button as a part, so the form has a default button for Enter in a
 * text field and a real submitter. The part carries the element's `form` attribute, so a button outside its form, joined to it by
 * that attribute, submits it with the part as the submitter and its name and value in the data; it follows the attribute.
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
      this.#own();
    });
    // The element's form attribute, written or changed later: the part follows it.
    this.use(() => {
      const observer = new MutationObserver(() => this.#own());
      observer.observe(this, { attributes: true, attributeFilter: ['form'] });
      return () => observer.disconnect();
    });
    // Which edge holds an icon: the first and last children in its row (text that is not white space, an element in flow; not the
    // submit part, a hidden element or one placed out of flow, such as a label a sidebar's rail hides). A style can take a child out
    // of the row with no change to the tree (a container query, an ancestor's class, a rule on aria-busy). That need not change the
    // button's size (a stretched button keeps its width), but it changes the child's: a display: none box is 0 by 0, a visually hidden
    // one 1px. So the resize observer watches the button and each of its element children, an intersection observer each child too (an inline child
    // has no size a resize observer reports), and a mark follows a resize of any of them or a child's leaving or entering the button's box.
    // A child made absolute at its own size in a button of set width resizes nothing and is not seen until the next change.
    this.use(() => {
      const inRow = (/** @type {ChildNode} */ n) => {
        // White space here is what HTML collapses (space, tab, line feeds, form feed); a non-breaking space is drawn, so it is content.
        if (n.nodeType === Node.TEXT_NODE) return /[^ \t\n\r\f]/.test(n.nodeValue ?? '');
        if (n.nodeType !== Node.ELEMENT_NODE || n === this.#submit) return false;
        const s = getComputedStyle(/** @type {Element} */ (n));
        if (s.display === 'none') return false;
        // The end icon the stylesheet pins to its cell while :state(icon-end) is absolute but still in the row (L-094). A page's own
        // absolute box (a visually hidden icon, 1px, or off the button) is not that: the pinned one is the button's inner height and inside it.
        if (s.position !== 'absolute' && s.position !== 'fixed') return true;
        if (s.position !== 'absolute' || !this.matches(':state(icon-end)') || n !== [...this.children].filter((c) => c.localName === 'ui-icon').at(-1)) return false;
        // Told by what pins it, not by its box (a box read under an ancestor's zoom is off by whole pixels, and the state the stylesheet pins it by
        // would flip with the read): the stylesheet's pin is inset 0 on the block axis and at the inline end. A page's own absolute
        // box (a visually hidden icon, one at another height, off the button or thin) differs in a used inset, its width or its height. Lengths here are computed ones, all in one space.
        const cs = getComputedStyle(/** @type {Element} */ (n));
        const zero = (/** @type {string} */ v) => v !== 'auto' && Math.abs(parseFloat(v)) < 0.5;
        if (!(zero(cs.top) && zero(cs.bottom) && zero(cs.insetInlineEnd))) return false;
        // No box (a closed dialog, a hidden parent) has no size to tell: the state it has stays, and its own resize observer marks again once it has one.
        if (!this.offsetWidth && !this.offsetHeight) return this.matches(':state(icon-end)');
        // The pin has the width of the button's end padding (one token) and the height of its inside, within half: a page's own thin or short box is neither. All in computed lengths, one space.
        const bs = getComputedStyle(this), len = (/** @type {string} */ v) => parseFloat(v) || 0;
        const inside = bs.boxSizing === 'border-box' ? len(bs.height) - len(bs.borderTopWidth) - len(bs.borderBottomWidth) : len(bs.height) + len(bs.paddingTop) + len(bs.paddingBottom);
        return Math.abs(len(cs.width) - len(bs.paddingInlineEnd)) <= 1 && len(cs.height) >= 0.5 * inside;
      };
      const mark = () => {
        const nodes = [...this.childNodes].filter(inRow);
        const icon = (/** @type {Node | undefined} */ n) => n?.nodeType === Node.ELEMENT_NODE && /** @type {Element} */ (n).localName === 'ui-icon';
        this.state('icon-start', icon(nodes[0]));
        this.state('icon-end', icon(nodes[nodes.length - 1]));
        // The row is one icon and nothing else (a second icon hidden or out of flow does not count): the icon alone, a square (L-213).
        this.state('icon-only', nodes.length === 1 && icon(nodes[0]));
      };
      // Marked in the next frame, not in the observer's callback: the mark changes the ends, which would resize the box inside the callback (a ResizeObserver loop error).
      const later = () => requestAnimationFrame(() => { if (this.isConnected) mark(); });
      const resize = new ResizeObserver(later);
      // A child that is inline in the label (a span, a b) has no size a ResizeObserver reports, so its going to display: none resizes nothing it
      // sees; it stops intersecting the button, which an IntersectionObserver rooted on the button reports (only as a cue: mark() reads the styles).
      const seen = new IntersectionObserver(later, { root: this });
      /** The element children it watches, so a removed one is let go and none is watched twice. @type {Set<Element>} */
      const watched = new Set();
      const watch = () => {
        const now = new Set([...this.children].filter((c) => c !== this.#submit));
        for (const c of watched) if (!now.has(c)) { resize.unobserve(c); seen.unobserve(c); watched.delete(c); }
        for (const c of now) if (!watched.has(c)) { resize.observe(c); seen.observe(c); watched.add(c); }
      };
      resize.observe(this);
      watch();
      mark();
      const observer = new MutationObserver((records) => {
        if (records.some((r) => r.type === 'childList' && r.target === this)) watch();
        mark();
      });
      observer.observe(this, { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style', 'class'] });
      return () => { observer.disconnect(); resize.disconnect(); seen.disconnect(); watched.clear(); };
    });
    // A disabled button is silent: nobody else hears its click.
    this.listen(this, 'click', (/** @type {Event} */ event) => {
      if (this.isDisabled && event.target !== this.#submit) { event.stopImmediatePropagation(); event.preventDefault(); }
    }, { capture: true });
    this.listen(this, 'click', (/** @type {Event} */ event) => {
      // A click on the part is the platform submitting already: Enter in a text field clicks the default button.
      if (event.target === this.#submit || this.isDisabled || !this.form) return;
      if (self.type === 'submit') {
        this.#own();
        const part = this.#submit;
        // The part is the submitter when the form owns it; otherwise the form is submitted with no submitter rather than throwing.
        HTMLFormElement.prototype.requestSubmit.call(this.form, part && part.form === this.form ? part : undefined);
      }
      else if (self.type === 'reset') HTMLFormElement.prototype.reset.call(this.form);
    });
  }
}
