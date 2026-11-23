// @ts-check
/**
 * nav-menu.js: BlockNavMenu, the class of <block-nav-menu>. Importing it registers nothing; nav-menu.define.js does.
 *
 *   <block-nav-menu aria-label="Main">
 *     <ul>
 *       <li><a href="/" aria-current="page">Home</a></li>
 *       <li><ui-disclosure><button data-part="summary" type="button">Products</button>
 *             <ul data-part="panel"><li><a href="/a">Alpha</a></li><li><a href="/b">Beta</a></li></ul></ui-disclosure></li>
 *     </ul>
 *   </block-nav-menu>
 *
 * The APG disclosure navigation menu (https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation/): a navigation
 * landmark (role navigation, named by the author's aria-label) of top-level links and ui-disclosure items whose panels are lists of links.
 * Each ui-disclosure is the author's and keeps its own summary, caret, keys and `open`. The block adds:
 *   one open at a time   when a disclosure opens, by a press, an action, a property write or its attribute, every other is closed by
 *                        removing its `open` attribute (which fires nothing) before the opening one's `input` reaches the page.
 *   Escape               closes the open panel and puts focus on its summary when focus was inside it (core/dismiss.js: the document's
 *                        stack of layers, so it is the topmost layer's, preventDefault keeps a modal dialog around the block open).
 *   focus leaving        focus moving outside the open disclosure (its summary and panel), to another item of the nav too, or a press
 *                        outside it, closes it.
 *   a held Enter         on a native button summary repeats its click, which would open and close the panel; the repeats are cancelled.
 * There are no arrow keys (the APG makes them optional): Tab and Shift+Tab move through the links, Enter and Space press a summary.
 * A disclosure that is not drawn (hidden, display: none, visibility: hidden) is never the open one, and Escape never returns focus to it (it has no layer). aria-current="page" on a link is styled by
 * the stylesheet. Disclosures are found when they are used: items may arrive after connect and in any define order.
 */
import { UIElement } from '../../core/element.js';
import { dismissable } from '../../core/dismiss.js';

/** Drawn: no `hidden` on it or above it, a box, and not visibility: hidden (a class or a style hides it as well). @param {Element} el */
const drawn = (el) => !el.closest('[hidden]') && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
/** The open disclosures that are drawn, in document order. @param {ParentNode} root @returns {HTMLElement[]} */
const openOnes = (root) => /** @type {HTMLElement[]} */ ([...root.querySelectorAll('ui-disclosure[open]')]).filter(drawn);

export class BlockNavMenu extends UIElement {
  static role = 'navigation';

  /** Closes every open disclosure but `keep` by removing its `open` attribute: this works on one not upgraded yet and fires nothing. @param {Element | null} keep */
  #closeOthers(keep) {
    for (const d of openOnes(this)) if (d !== keep) d.removeAttribute('open');
  }

  connected() {
    /** The layer of each open disclosure on the document's stack. @type {Map<HTMLElement, () => void>} */
    const layers = new Map();
    const reconcile = () => {
      const open = openOnes(this);
      for (const [d, off] of layers) if (!open.includes(d)) { off(); layers.delete(d); }
      for (const d of open) {
        const panel = /** @type {HTMLElement | null} */ (d.querySelector(':scope > [data-part="panel"]'));
        if (!panel || layers.has(d)) continue;
        layers.set(d, dismissable(panel, { anchor: d, onDismiss: (reason) => {
          layers.delete(d);
          const summary = /** @type {HTMLElement | null} */ (d.querySelector('[data-part="summary"]'));
          const inside = d.contains(this.ownerDocument.activeElement);
          d.removeAttribute('open');
          // Escape with focus in the panel (or on the summary): the summary takes it, if it is drawn.
          if (reason === 'escape' && inside && summary) summary.focus();
        } }));
      }
      this.state('open', open.length > 0);
    };

    // A disclosure opened by the change path: its write is done and its input is about to fire, so the others close first.
    this.listen(this, 'input', (/** @type {Event} */ event) => {
      const d = /** @type {Element} */ (event.target);
      if (d.localName === 'ui-disclosure' && d.hasAttribute('open') && drawn(d)) this.#closeOthers(d);
    }, { capture: true });

    // A held Enter on a native button summary repeats its click: it would open and close the panel over and over.
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      const t = /** @type {Element} */ (event.target);
      if (event.key === 'Enter' && event.repeat && t.matches?.('ui-disclosure > [data-part="summary"], ui-disclosure > :is(h1, h2, h3, h4, h5, h6) > [data-part="summary"]')) event.preventDefault();
    }, { capture: true });

    // Every other way a disclosure opens or arrives (a property write, an attribute, markup added): the newest open one stays.
    this.use(() => {
      const observer = new MutationObserver((records) => {
        let opened = null;
        for (const r of records) {
          const t = /** @type {HTMLElement} */ (r.target);
          if (r.type === 'attributes' && t.localName === 'ui-disclosure' && t.hasAttribute('open') && drawn(t)) opened = t;
          for (const n of r.addedNodes) {
            if (!(n instanceof Element)) continue;
            const added = [...(n.matches('ui-disclosure[open]') ? [n] : []), ...n.querySelectorAll('ui-disclosure[open]')].filter(drawn);
            if (added.length) opened = added[added.length - 1];
          }
        }
        const open = openOnes(this);
        if (open.length > 1) this.#closeOthers(opened ?? open[0]);
        reconcile();
      });
      observer.observe(this, { childList: true, attributes: true, subtree: true, attributeFilter: ['open', 'hidden', 'class', 'style'] });
      return () => { observer.disconnect(); for (const off of layers.values()) off(); layers.clear(); };
    });
    const first = openOnes(this);
    if (first.length > 1) this.#closeOthers(first[0]);
    reconcile();
  }
}
