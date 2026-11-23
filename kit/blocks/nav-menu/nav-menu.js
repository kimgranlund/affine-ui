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
 *   a link followed   in a panel it closes that panel, and the panels around it (a disclosure nested in a panel is one level down).
 *   inside the screen  an open panel is no wider than the viewport and is shifted inline, by what it would run over, to lie inside it (measured
 *                      when it opens; a resize while it is open does not move it).
 * One open at a time is per level: a disclosure nested in a panel is a sibling only of those in the same list, so opening it leaves its parent open.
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

/** The disclosure whose panel a disclosure is in, or null for one of the bar: disclosures of one level are siblings, and one of them is open at a time. @param {Element} d */
const levelOf = (d) => d.parentElement?.closest('ui-disclosure') ?? null;

/** Keeps a panel inside the viewport: no wider than it, shifted inline by what it would run over. Measured here, since CSS does not know where its item is. @param {HTMLElement} panel */
const fit = (panel) => {
  const root = panel.ownerDocument.documentElement, width = root.clientWidth;
  panel.style.maxInlineSize = `${width}px`;
  panel.style.translate = '';
  const box = panel.getBoundingClientRect();
  const shift = box.left < 0 ? -box.left : box.right > width ? width - box.right : 0;
  if (shift) panel.style.translate = `${shift}px`;
};

export class BlockNavMenu extends UIElement {
  static role = 'navigation';

  /** Closes the other open disclosures of `keep`'s level by removing their `open` attribute: this works on one not upgraded yet and fires nothing. @param {Element} keep */
  #closeOthers(keep) {
    const level = levelOf(keep);
    for (const d of openOnes(this)) if (d !== keep && levelOf(d) === level) d.removeAttribute('open');
  }

  /** At most one open disclosure in each level: `prefer` stays where it is one of them, else the first. @param {Element | null} prefer */
  #oneEach(prefer) {
    /** @type {Map<Element | null, HTMLElement[]>} */
    const levels = new Map();
    for (const d of openOnes(this)) { const k = levelOf(d); levels.set(k, [...levels.get(k) ?? [], d]); }
    for (const open of levels.values()) if (open.length > 1) this.#closeOthers(prefer && open.includes(/** @type {HTMLElement} */ (prefer)) ? prefer : open[0]);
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
        /** @type {any} */ (d).settled?.then(() => { if (d.hasAttribute('open')) fit(panel); });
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

    // A link followed from a panel closes the panels it is in (the page it opens is not under them).
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
      for (let d = link?.closest('ui-disclosure') ?? null; d; d = levelOf(d)) d.removeAttribute('open');
    });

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
        this.#oneEach(opened);
        reconcile();
      });
      observer.observe(this, { childList: true, attributes: true, subtree: true, attributeFilter: ['open', 'hidden', 'class', 'style'] });
      return () => { observer.disconnect(); for (const off of layers.values()) off(); layers.clear(); };
    });
    this.#oneEach(null);
    reconcile();
  }
}
