// @ts-check
/**
 * <ui-accordion> <ui-disclosure>…</ui-disclosure> <ui-disclosure>…</ui-disclosure> </ui-accordion>
 * A sibling of the disclosure views (docs/loops/parity/plan.md, F3): a group of ui-disclosure, the APG Accordion pattern.
 * Each member keeps its own summary, keys, `open` and change path (../disclosure/disclosure.js); the accordion has no value an agent
 * changes (`static agent` stays null).
 *
 * Keys, with the focus on a member's summary and no modifier: Down and Up move it to the next and the previous summary, Home and End to the first and the last (the APG's optional keys). They stop at the
 * ends, as block-nav-menu's do, and pass over a disabled member and one that is not drawn. Every summary stays a Tab stop, since the panels between them hold content Tab must reach. A key pressed in a panel, on
 * a control in a summary, or in an accordion inside a panel is not the accordion's.
 *
 * Members: the ui-disclosure children of the element, direct children only, so a disclosure inside a member's panel is that
 * member's content and never a member.
 * Unless `multiple`, at most one member is open: when a member opens, by a press, an action, a property write or its
 * attribute, every other member is closed by removing its `open` attribute, which fires no beforechange, input or change on it. A member
 * that opens by the change path has had its beforechange approved first: a refused one opens nothing and closes nothing. The
 * others are closed before the opening member's input reaches the accordion or the member, so their listeners never see two open.
 * At connect, when `multiple` turns off and when members are added, the first open member stays open and the others close.
 */
import { UIElement } from '../../core/element.js';
import { disabledOf, drawnOnPage } from '../../core/roving.js';

export class UIAccordion extends UIElement {
  static props = { multiple: Boolean };

  /** The member disclosures, in order. @returns {HTMLElement[]} */
  get members() { return /** @type {HTMLElement[]} */ ([...this.querySelectorAll(':scope > ui-disclosure')]); }

  /** Closes every member but `keep` by removing its `open` attribute, which works on a member not yet upgraded and, like a property write, fires nothing. @param {HTMLElement | null} keep */
  #closeOthers(keep) {
    if (this.multiple) return;
    for (const m of this.members) if (m !== keep && m.hasAttribute('open')) m.removeAttribute('open');
  }

  /** Keeps the first open member open and closes the rest. */
  #one() { this.#closeOthers(this.members.find((m) => m.hasAttribute('open')) ?? null); }

  connected() {
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const step = { ArrowDown: 1, ArrowUp: -1, Home: -Infinity, End: Infinity }[event.key];
      if (!step) return;
      /** @type {HTMLElement[]} */
      const summaries = [];
      for (const m of this.members) {
        const s = /** @type {HTMLElement | null} */ (m.querySelector(':scope > [data-part="summary"], :scope > :is(h1, h2, h3, h4, h5, h6) > [data-part="summary"]'));
        if (s && (s === event.target || (!disabledOf(m) && drawnOnPage(s)))) summaries.push(s);
      }
      const at = summaries.indexOf(/** @type {HTMLElement} */ (event.target));
      if (at < 0) return;
      // Also at an end, where the focus stays: the page must not scroll under a key that moves the focus elsewhere.
      event.preventDefault();
      const to = summaries[Math.max(0, Math.min(summaries.length - 1, at + step))];
      if (to !== event.target) to.focus();
    });
    // Tracks `multiple` only: #one reads the members' `open` attribute, no signal, so a later opening never re-runs this and
    // closes it, and members parsed with the accordion, not yet upgraded when it connects, count too.
    this.effect(() => { this.multiple; this.#one(); });
    // A member opened by its change path: the write is done and its input is about to fire, so close the others first. The
    // input is the first event after the write (core/element.js, proposeChange), dispatched on the member, captured here.
    this.listen(this, 'input', (/** @type {Event} */ event) => {
      const m = /** @type {any} */ (event.target);
      if (m.parentElement === this && m.localName === 'ui-disclosure' && m.hasAttribute('open')) this.#closeOthers(m);
    }, { capture: true });
    // Any other way a member opens (a property write, its attribute) or arrives: the `open` attribute follows the property.
    this.observe(this, { childList: true, attributes: true, subtree: true, attributeFilter: ['open'] }, (records) => {
      let opened = null;
      for (const r of records) {
        const t = /** @type {any} */ (r.target);
        if (r.type === 'attributes' && t.parentElement === this && t.localName === 'ui-disclosure' && t.hasAttribute('open')) opened = t;
      }
      if (opened) this.#closeOthers(opened);
      else if (records.some((r) => r.type === 'childList')) this.#one();
    });
  }
}
