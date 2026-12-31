// @ts-check
/**
 * <ui-disclosure><span data-part="summary">Shipping</span><div data-part="panel">…</div></ui-disclosure>
 * The pilot of the disclosure views (docs/loops/parity/plan.md, F3): a summary that shows and hides a panel, the APG
 * Disclosure pattern. Accordion, tabs and carousel copy this file's shape: find the author's parts, mount the trigger
 * through core/disclosure.js, change the value only through proposeChange, write ARIA and states in one effect each.
 *
 * Parts, all the author's but the caret:
 *   summary  a child marked data-part="summary", or one level down inside an h1–h6 child (the heading gives the outline structure, not size).
 *            Any element but a native <button> gets role="button", a tab stop (tabStop) and `press` (Enter and Space become a
 *            click); a native <button> keeps its own role, focus and keys. It gets aria-expanded and aria-controls (disclosure()).
 *   panel    a child marked data-part="panel": `hidden` while closed, written by the element. One the author wrote with
 *            hidden="until-found" keeps that value while closed, so the browser's find reads it, and a match opens the element.
 *   caret    a span the element creates first (ensurePart), aria-hidden, holding the caret-down glyph; the stylesheet lays it
 *            over the start of the summary's row and lets a press through to the summary. An author's own caret is kept.
 * The element is a group named by the summary: aria-labelledby names the summary's id (made when it has none), unless the
 * author wrote aria-label or aria-labelledby on the element.
 * The value is `open` (a Boolean prop; the attribute and the property follow each other). It changes only through the change path, key `open`:
 *   a click on the summary, Enter or Space   beforechange with reason `press` and the event, then input and change;
 *   setOpen(open), toggle()                   the actions a script or an agent calls: reason `imperative`, no event.
 * Each action returns true if `open` changed, false if it was disabled, unchanged or refused. A property write fires nothing.
 * `disabled` stops every press and action and sets aria-disabled on the summary; a span summary also loses the tab stop the
 * element gave it, while a native button, or a summary with the author's own tabindex, keeps its tab stop. Without a summary or a panel the element does nothing.
 */
import { UIElement } from '../../core/element.js';
import { disclosure } from '../../core/disclosure.js';
import { press, tabStop } from '../shared.js';

// Phosphor caret-down, bold (MIT; @phosphor-icons/core 2.1.1 assets/bold/caret-down-bold.svg). Wave 0 of the parity plan moves it into ../icon/marks.js as CARET_DOWN; until then it lives here.
const CARET_DOWN = 'M216.49,104.49l-80,80a12,12,0,0,1-17,0l-80-80a12,12,0,0,1,17-17L128,159l71.51-71.52a12,12,0,0,1,17,17Z';

let made = 0;

export class UIDisclosure extends UIElement {
  /** A group named by its summary (aria-labelledby): ARIA does not let a generic element be named, and an agent reads the name. */
  static role = 'group';
  static props = {
    open: Boolean,
    disabled: Boolean,
  };
  static parts = { caret: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { 'aria-hidden': 'true' } } };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). */
  static agent = Object.freeze({ component: 'disclosure', key: 'open', actions: Object.freeze(['setOpen', 'toggle']) });

  /** The author wrote hidden="until-found" on the panel. */
  #found = false;

  /** The summary: a direct child, or one inside a heading child; never one of a nested disclosure. @returns {HTMLElement | null} */
  get summary() {
    return this.querySelector(':scope > [data-part="summary"], :scope > :is(h1, h2, h3, h4, h5, h6) > [data-part="summary"]');
  }

  /** @returns {HTMLElement | null} */
  get panel() { return this.querySelector(':scope > [data-part="panel"]'); }

  /** An action: proposes `open`, reason `imperative`. @param {boolean} open @returns {boolean} True if it changed. */
  setOpen(open) {
    return !this.disabled && this.proposeChange('open', !!open, { reason: 'imperative' });
  }

  /** An action: proposes the other state, reason `imperative`. @returns {boolean} True if it changed. */
  toggle() { return this.setOpen(!this.open); }

  connected() {
    const summary = this.summary, panel = this.panel;
    this.effect(() => { this.state('open', this.open); this.state('disabled', this.disabled); });
    if (!summary || !panel) return;
    const caret = /** @type {HTMLElement} */ (this.ensurePart('caret'));
    if (!caret.firstChild) caret.innerHTML = `<svg viewBox="0 0 256 256"><path d="${CARET_DOWN}"></path></svg>`;
    // The name: the summary's text, through aria-labelledby, unless the author named the element. The summary gets an id when it has none.
    if (!this.hasAttribute('aria-label') && !this.hasAttribute('aria-labelledby')) {
      const madeId = summary.id ? null : (summary.id = `ui-disclosure-summary-${++made}`);
      this.setAttribute('aria-labelledby', summary.id);
      const id = summary.id;
      this.use(() => () => {
        if (this.getAttribute('aria-labelledby') === id) this.removeAttribute('aria-labelledby');
        if (madeId !== null && summary.id === madeId) summary.removeAttribute('id');
      });
    }
    const native = summary.localName === 'button';
    if (!native) {
      if (!summary.hasAttribute('role')) summary.setAttribute('role', 'button');
      this.effect(() => tabStop(summary, this.disabled));
      this.use(() => press(summary, { disabled: () => this.disabled }));
    }
    let wroteDisabled = false;
    this.effect(() => {
      if (this.disabled) { if (summary.getAttribute('aria-disabled') !== 'true') { summary.setAttribute('aria-disabled', 'true'); wroteDisabled = true; } }
      else if (wroteDisabled) { summary.removeAttribute('aria-disabled'); wroteDisabled = false; }
    });
    // The browser's own way to search what is closed: only where the author asked for it, and never while disabled.
    if (panel.getAttribute('hidden') === 'until-found') this.#found = true;
    this.effect(() => {
      const want = this.open ? null : this.#found && !this.disabled ? 'until-found' : '';
      if (panel.getAttribute('hidden') !== want) { if (want === null) panel.removeAttribute('hidden'); else panel.setAttribute('hidden', want); }
    });
    // The browser shows the match once this returns. Refused, `hidden` is plain by then, which Chromium and WebKit heed; Firefox (159) takes `hidden` off all the same, after every listener and its microtasks, so it is put back before the next paint.
    this.listen(panel, 'beforematch', (event) => { 
      if (event.target !== panel || this.open || this.proposeChange('open', true, { reason: 'press', event })) return;
      panel.setAttribute('hidden', '');
      requestAnimationFrame(() => { if (!this.open && !panel.hasAttribute('hidden')) panel.setAttribute('hidden', ''); });
    });
    this.use(() => disclosure(summary, {
      target: panel,
      open: () => this.open,
      toggle: (event) => { this.proposeChange('open', !this.open, { reason: 'press', event }); },
      disabled: () => this.disabled,
    }));
  }
}
