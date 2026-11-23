// @ts-check
/**
 * <ui-accordion> <ui-disclosure>…</ui-disclosure> <ui-disclosure>…</ui-disclosure> </ui-accordion>
 * A sibling of the disclosure views (docs/loops/parity/plan.md, F3): a group of ui-disclosure, the APG Accordion pattern.
 * Each member keeps its own summary, keys, `open` and change path (../disclosure/disclosure.js); the accordion has no key of
 * its own and no value an agent changes (`static agent` stays null).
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

export class UIAccordion extends UIElement {
  static props = { multiple: Boolean };

  /** The member disclosures, in order. @returns {HTMLElement[]} */
  get members() { return /** @type {HTMLElement[]} */ ([...this.querySelectorAll(':scope > ui-disclosure')]); }

  /** Closes every member but `keep` by removing its `open` attribute, which works on a member not yet upgraded and, like a property write, fires nothing. @param {HTMLElement | null} keep */
  #closeOthers(keep) {
    if ((/** @type {any} */ (this)).multiple) return;
    for (const m of this.members) if (m !== keep && m.hasAttribute('open')) m.removeAttribute('open');
  }

  /** Keeps the first open member open and closes the rest. */
  #one() { this.#closeOthers(this.members.find((m) => m.hasAttribute('open')) ?? null); }

  connected() {
    const self = /** @type {any} */ (this);
    // Tracks `multiple` only: #one reads the members' `open` attribute, no signal, so a later opening never re-runs this and
    // closes it, and members parsed with the accordion, not yet upgraded when it connects, count too.
    this.effect(() => { self.multiple; this.#one(); });
    // A member opened by its change path: the write is done and its input is about to fire, so close the others first. The
    // input is the first event after the write (core/element.js, proposeChange), dispatched on the member, captured here.
    this.listen(this, 'input', (/** @type {Event} */ event) => {
      const m = /** @type {any} */ (event.target);
      if (m.parentElement === this && m.localName === 'ui-disclosure' && m.hasAttribute('open')) this.#closeOthers(m);
    }, { capture: true });
    // Any other way a member opens (a property write, its attribute) or arrives: the `open` attribute follows the property.
    this.use(() => {
      const observer = new MutationObserver((records) => {
        let opened = null;
        for (const r of records) {
          const t = /** @type {any} */ (r.target);
          if (r.type === 'attributes' && t.parentElement === this && t.localName === 'ui-disclosure' && t.hasAttribute('open')) opened = t;
        }
        if (opened) this.#closeOthers(opened);
        else if (records.some((r) => r.type === 'childList')) this.#one();
      });
      observer.observe(this, { childList: true, attributes: true, subtree: true, attributeFilter: ['open'] });
      return () => observer.disconnect();
    });
  }
}
