// @ts-check
/**
 * <ui-context-menu>
 *   <div data-part="target">Canvas</div>
 *   <ui-menu><ui-menu-item value="cut">Cut</ui-menu-item><ui-menu-item value="copy">Copy</ui-menu-item></ui-menu>
 * </ui-context-menu>
 * A context menu, a sibling of ui-menu (docs/loops/parity/plan.md, F2): an author `[data-part=target]` and a child ui-menu with no
 * `for`. The element wires the two and draws nothing of its own but the target's focus ring; the menu is the pilot's, unchanged.
 *   - `contextmenu` on the target (a right click, the menu key) is prevented and calls the menu's openAt at the event's
 *     point; a point outside the target (a key's contextmenu) opens it at the target instead. When the event comes while a button
 *     is still held (macOS fires it at the press), the menu opens a task after that pointer's release, at the press's point: an
 *     auto popover shown before the release is closed by the browser's light dismiss at the release when the pointer is not on it.
 *   - Shift+F10 on the target, prevented, opens it at the target: its start edge and its bottom, inside the viewport. Under rtl the
 *     menu runs to the left of its point (ui-menu's openAt), so the start edge is the target's right. A contextmenu
 *     the browser makes from that key in the same task is ignored.
 *   - Before opening, focus moves to the target (no scroll), so Escape, Tab and an item's click put focus back there (openAt's rule).
 *   - The target gets tabindex 0 unless the author wrote one, also a target added or replaced later. The target and the menu are
 *     looked up at each event, so a replaced one is used at once.
 * `disabled` gives the target back to the page and the browser: a contextmenu and Shift+F10 are neither prevented nor answered (the browser's own menu
 * opens), an open menu closes, one waiting for its button's release never opens, and the tabindex this element wrote on the target goes, once focus has left the target; an author's stays.
 * An event already prevented (a context menu nested inside this target) is left alone.
 */
import { UIElement } from '../../core/element.js';

export class UIContextMenu extends UIElement {
  static props = { disabled: Boolean };

  /** The targets whose tabindex this element wrote: it takes off no other. @type {WeakSet<HTMLElement>} */
  #stops = new WeakSet();

  /** Its target part, looked up at each use. @returns {HTMLElement | null} */
  get target() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="target"]')); }
  /** Its menu, looked up at each use. @returns {HTMLElement | null} */
  get menu() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > ui-menu')); }

  /** The target an event is on. @param {Event} event */
  #on(event) { const t = this.target; return t && event.target instanceof Node && t.contains(event.target) ? t : null; }

  /** Focus to the target, then open the menu at a point. @param {HTMLElement} target @param {number} x @param {number} y */
  #open(target, x, y) {
    const menu = /** @type {any} */ (this.menu);
    if (!menu || !target.isConnected || this.disabled) return;
    if (document.activeElement !== target) target.focus({ preventScroll: true });
    menu.openAt(x, y);
  }

  connected() {
    let fromKey = false, waiting = new AbortController();
    // A tab stop on the target, unless the author gave it one; a target added or replaced later gets one too. None while disabled.
    const stop = () => { const t = this.target; if (t && !this.disabled && !t.hasAttribute('tabindex')) { t.tabIndex = 0; this.#stops.add(t); } };
    this.effect(() => {
      if (!this.disabled) { stop(); return; }
      waiting.abort();
      /** @type {any} */ (this.menu)?.close?.();
      const t = this.target;
      if (!t || !this.#stops.has(t)) return;
      const drop = () => { if (t.getAttribute('tabindex') === '0') t.removeAttribute('tabindex'); this.#stops.delete(t); };
      if (document.activeElement !== t) { drop(); return; }
      // The closed menu has just given focus back to it, or it had it: without a tabindex it would lose it to the body. It goes when focus does.
      t.addEventListener('blur', drop, { once: true });
      return () => t.removeEventListener('blur', drop);
    });
    this.observe(this, { childList: true }, stop);

    this.listen(this, 'contextmenu', (/** @type {MouseEvent} */ event) => {
      const target = this.#on(event);
      if (!target || event.defaultPrevented || !this.menu || this.disabled) return;
      event.preventDefault();
      if (fromKey) return;
      const r = target.getBoundingClientRect();
      const inside = event.clientX >= r.left && event.clientX <= r.right && event.clientY >= r.top && event.clientY <= r.bottom && (event.clientX || event.clientY);
      const [x, y] = inside ? [event.clientX, event.clientY] : this.#at(target);
      waiting.abort();
      if (!event.buttons) { this.#open(target, x, y); return; }
      waiting = new AbortController();
      const go = () => { waiting.abort(); setTimeout(() => this.#open(target, x, y)); };
      window.addEventListener('pointerup', go, { capture: true, signal: waiting.signal });
      window.addEventListener('pointercancel', go, { capture: true, signal: waiting.signal });
    });
    this.effect(() => () => waiting.abort());
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      const target = this.target;
      if (!target || event.target !== target || event.defaultPrevented || !this.menu || this.disabled) return;
      if (event.key !== 'F10' || !event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) return;
      event.preventDefault();
      if (event.repeat) return;
      fromKey = true;
      setTimeout(() => { fromKey = false; });
      this.#open(target, ...this.#at(target));
    });
  }

  /** Where a key opens it: the target's start edge (its right under the menu's :dir(rtl), where openAt puts the menu's right edge) and its bottom,
   * clamped into the viewport (openAt then slides the menu inside). @param {HTMLElement} target @returns {[number, number]} */
  #at(target) {
    const r = target.getBoundingClientRect(), w = document.documentElement.clientWidth, h = document.documentElement.clientHeight;
    const start = this.menu?.matches(':dir(rtl)') ? r.right : r.left;
    return [Math.min(Math.max(start, 0), w), Math.min(Math.max(r.bottom, 0), h)];
  }
}
