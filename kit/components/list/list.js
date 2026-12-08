// @ts-check
/**
 * <ui-list orientation="horizontal"> … </ui-list>
 * A list of the author's children that scrolls in one direction: a column that scrolls down (the default), or with
 * orientation="horizontal" a row that scrolls sideways with its scrollbar hidden and each child capped in width. A2UI's List.
 * It is styled by list.css; the class only keeps its states and its tab stop, and takes the keys.
 *
 * It has no role of its own: its children are any components, and a list role would need each to be a listitem.
 * States, kept by core/fit.js: refitted when its size or a child's changes, when anything under it is added, removed or has its
 * text or its class, style or hidden changed in place, on each scroll and after a key; kept as they are while the list has no box
 * (hidden, a closed dialog); `settled` covers a pending fit:
 *   overflow   its content is longer than its room along its axis: then it is a tab stop (tabindex 0), unless the author
 *              wrote a tabindex; the tabindex it wrote goes when it no longer overflows, and on disconnect.
 *   at-start   it is scrolled to its start (also when it does not overflow).
 *   at-end     it is scrolled to its end (also when it does not overflow).
 * Keys, on the element itself (a key inside a child is the child's): on its axis the next and previous arrow (Down and Up;
 * Right and Left, mirrored right to left) scroll by one child: the next drawn child's start meets the start of its room,
 * but never further than the room's own size; Home and End scroll to the start and the end. The scroll is the page's
 * scroll-behavior: instant unless the page sets smooth.
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';
import { fit } from '../../core/fit.js';

export class UIList extends UIElement {
  static props = {
    orientation: { type: String, values: ['vertical', 'horizontal'], default: 'vertical' },
  };

  connected() {
    const self = /** @type {any} */ (this);
    const horizontal = () => self.orientation === 'horizontal';
    const rtl = () => horizontal() && getComputedStyle(this).direction === 'rtl';
    /** The scroll along the axis, from the start, and how far it can go. */
    const where = () => {
      const h = horizontal();
      return { at: h ? Math.abs(this.scrollLeft) : this.scrollTop, max: Math.max(0, h ? this.scrollWidth - this.clientWidth : this.scrollHeight - this.clientHeight) };
    };
    if (this.dataset.tabindex === undefined) this.dataset.tabindex = this.hasAttribute('tabindex') ? 'author' : 'kit';
    /** Bumped by a scroll and a key: the fit rereads the scroll metrics. */
    const scrolled = signal(0);
    const settle = (/** @type {{ over: boolean, start: boolean, end: boolean }} */ v) => {
      this.state('overflow', v.over);
      this.state('at-start', v.start);
      this.state('at-end', v.end);
      if (this.dataset.tabindex !== 'kit') return;
      if (v.over) { if (this.getAttribute('tabindex') !== '0') this.setAttribute('tabindex', '0'); }
      else if (this.hasAttribute('tabindex')) this.removeAttribute('tabindex');
    };
    this.use(fit, {
      observe: () => [...this.children],
      when: () => { void self.orientation; return scrolled.value; },
      read: () => { const { at, max } = where(); return { over: max > 0, start: at <= 0.5, end: at >= max - 0.5 }; },
      write: settle,
    });
    this.use(() => () => {
      if (this.dataset.tabindex === 'kit') this.removeAttribute('tabindex');
      delete this.dataset.tabindex;
    });
    this.listen(this, 'scroll', () => { scrolled.value++; }, { passive: true });

    /** Where each drawn child's start lands as a scroll offset: its start meets the start of the room (inside the padding). */
    const stops = () => {
      const h = horizontal(), flip = rtl(), box = this.getBoundingClientRect(), st = getComputedStyle(this), { at } = where();
      const px = (/** @type {string} */ n) => parseFloat(st.getPropertyValue(n)) || 0;
      const edge = h ? (flip ? box.right - px('border-right-width') : box.left + px('border-left-width')) : box.top + px('border-top-width');
      const pad = h ? px(flip ? 'padding-right' : 'padding-left') : px('padding-top');
      return [...this.children].filter((c) => c.checkVisibility({ visibilityProperty: true })).map((c) => {
        const r = c.getBoundingClientRect();
        return (h ? (flip ? edge - r.right : r.left - edge) : r.top - edge) + at - pad;
      });
    };
    const scrollTo = (/** @type {number} */ to) => {
      if (horizontal()) this.scrollLeft = rtl() ? -to : to; else this.scrollTop = to;
    };

    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.target !== this || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const h = horizontal(), flip = rtl();
      const ways = /** @type {Record<string, number>} */ (h ? { ArrowRight: flip ? -1 : 1, ArrowLeft: flip ? 1 : -1 } : { ArrowDown: 1, ArrowUp: -1 });
      const way = { ...ways, Home: -Infinity, End: Infinity }[event.key];
      if (way === undefined) return;
      event.preventDefault();
      const { at, max } = where(), room = h ? this.clientWidth : this.clientHeight;
      let to;
      if (way === -Infinity) to = 0;
      else if (way === Infinity) to = max;
      else if (way > 0) to = Math.min(...stops().filter((s) => s > at + 0.5), at + room);
      else to = Math.max(...stops().filter((s) => s < at - 0.5), at - room);
      scrollTo(Math.min(max, Math.max(0, to)));
      scrolled.value++;
    });
  }
}
