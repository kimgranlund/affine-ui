// @ts-check
/**
 * <ui-menubar aria-label="App">
 *   <ui-menu-item id="file">File</ui-menu-item><ui-menu for="file"><ui-menu-item value="new">New</ui-menu-item></ui-menu>
 *   <ui-menu-item id="edit">Edit</ui-menu-item><ui-menu for="edit"><ui-menu-item value="cut">Cut</ui-menu-item></ui-menu>
 * </ui-menubar>
 * The APG menubar, a sibling of ui-menu (docs/loops/parity/plan.md, F2). The element is the bar: role menubar, a row of its own
 * ui-menu-item children (the bar items), each the trigger of the ui-menu inside the bar whose `for` is its id. The menus are the
 * pilot's, unchanged: each opens below its bar item, keeps its own keys, typeahead and closing, and puts focus back on its bar item.
 * The bar owns:
 *   - one Tab stop: horizontal roving among the bar items (../../core/roving.js, focus mode, wrap; Home and End), and typeahead
 *     (../../core/typeahead.js). A bar item that is disabled is skipped; one that is not drawn (its own hidden, or a hidden
 *     ancestor inside the bar) is never focused, typed to or moved to.
 *   - Enter and Space on a bar item: a click, which opens its menu on the first item (the menu's trigger wiring); Down and Up
 *     are the menu's (first and last item).
 *   - Left and Right inside an open menu that no submenu took: the chain closes, focus moves to the previous or next enabled bar
 *     item, round the ends, and its menu opens on its first item (a bar item with no menu just takes focus). Left in a submenu
 *     closes the submenu and Right on an item with a submenu opens it (mirrored under rtl): the menu's, as before.
 *   - The mouse moved onto another enabled bar item while a bar menu is open: that menu closes and the item's opens, as the arrows do. A bar item with no menu, a touch and a pen change nothing;
 *     with no menu open a move does nothing: a click opens the first. The first click on a bar item the mouse switched to keeps its menu open; the next closes it.
 *   - The focused bar item removed: focus moves to the enabled item now at its place, else the nearest one before.
 *   - A bar item added or replaced by a script: the bar sets `for` again on the menu whose `for` is its id, so the menu wires to it.
 * Under a computed direction rtl the bar's Left and Right are logical (roving's rule: Left is next), and so is the move between
 * open menus; the menus mirror too (menu.manifest.ts): in an open menu Left on an item with a submenu opens it and Right in the submenu
 * closes it, before the bar's move (the menu's key handler prevents the key).
 */
import { UIElement } from '../../core/element.js';
import { roving, drawnIn, disabledOf } from '../../core/roving.js';
import { typeahead } from '../../core/typeahead.js';

/** @param {Element} el */
const isItem = (el) => el.localName === 'ui-menu-item';

export class UIMenubar extends UIElement {
  static role = 'menubar';
  static props = {};

  /** Its bar items, in order: its ui-menu-item children that are drawn. @returns {HTMLElement[]} */
  #items() {
    return /** @type {HTMLElement[]} */ ([...this.children].filter((c) => isItem(c) && drawnIn(this, c)));
  }
  /** @param {HTMLElement} i */
  #off(i) { return disabledOf(i); }
  /** The bar's menu of a bar item, looked up at each use. @param {HTMLElement} item @returns {HTMLElement | null} */
  #menuOf(item) {
    if (!item.id) return null;
    return /** @type {HTMLElement | null} */ ([...this.children].find((c) => c.localName === 'ui-menu' && c.getAttribute('for') === item.id) ?? null);
  }
  /** The bar's own menu an element sits in, at any depth of submenus. @param {EventTarget | null} t @returns {HTMLElement | null} */
  #rootMenu(t) {
    for (let m = t instanceof Element ? t.closest('ui-menu') : null; m; m = m.parentElement?.closest('ui-menu') ?? null) if (m.parentElement === this) return /** @type {HTMLElement} */ (m);
    return null;
  }

  /** The bar item whose menu the mouse opened by moving there: its next click, the one the person was on the way to make, keeps it open. @type {HTMLElement | null} */
  #swept = null;

  /** Closes the bar's open menu and opens another bar item's, if it has one. @param {HTMLElement} menu @param {HTMLElement} to */
  #switch(menu, to) {
    this.#swept = null;
    // Focus first, so the open chain closes on focus leaving it (core/dismiss.js) and focus is never on a hidden item.
    to.focus();
    /** @type {any} */ (menu).close();
    const next = this.#menuOf(to);
    if (next) /** @type {any} */ (next).open = true;
  }

  connected() {
    this.use(roving, { items: () => this.#items(), orientation: 'horizontal', wrap: true, page: 0, mode: 'focus', disabled: (/** @type {HTMLElement} */ i) => this.#off(i) });
    this.use(typeahead, { items: () => this.#items(), disabled: (/** @type {HTMLElement} */ i) => this.#off(i), label: (/** @type {any} */ i) => i.label ?? (i.textContent ?? '').trim(), onMatch: (/** @type {HTMLElement} */ i) => i.focus() });

    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const t = /** @type {HTMLElement} */ (event.target), k = event.key;
      const items = this.#items();
      if (items.includes(t)) {
        if (k !== 'Enter' && k !== ' ') return;
        event.preventDefault();
        if (!event.repeat && !this.#off(t)) t.click();
        return;
      }
      if (k !== 'ArrowLeft' && k !== 'ArrowRight' || event.shiftKey) return;
      const menu = this.#rootMenu(t);
      const from = menu && items.find((i) => i.id && menu.getAttribute('for') === i.id);
      if (!menu || !from) return;
      event.preventDefault();
      const forward = (k === 'ArrowRight') !== (getComputedStyle(this).direction === 'rtl');
      const on = items.filter((i) => !this.#off(i) || i === from), at = on.indexOf(from);
      const to = on[(at + (forward ? 1 : -1) + on.length) % on.length];
      if (!to || to === from) return;
      this.#switch(menu, to);
    });

    this.listen(this, 'pointermove', (/** @type {PointerEvent} */ event) => {
      // A bar that moved under a resting mouse is not a move, as in ui-menu.
      if (event.pointerType !== 'mouse' || (event.movementX === 0 && event.movementY === 0)) return;
      const t = event.target, to = t instanceof Element ? this.#items().find((i) => i.contains(t)) : undefined;
      const open = /** @type {HTMLElement | undefined} */ ([...this.children].find((c) => c.localName === 'ui-menu' && /** @type {any} */ (c).open));
      const next = to && !this.#off(to) ? this.#menuOf(to) : null;
      if (to && open && next && next !== open) { this.#switch(open, to); this.#swept = to; }
    });
    // After the menu's own click (this one bubbles from its trigger), which closed it.
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      const item = this.#swept;
      if (!item || !(event.target instanceof Node)) return;
      this.#swept = null;
      const menu = this.#menuOf(item);
      if (item.contains(event.target) && menu) /** @type {any} */ (menu).open = true;
    });

    // The focused bar item removed: focus goes to the enabled item now at its place, else the nearest one before it.
    let focused = /** @type {{ item: HTMLElement, at: number } | null} */ (null);
    this.listen(this, 'focusin', (/** @type {FocusEvent} */ event) => { const t = /** @type {HTMLElement} */ (event.target), all = this.#items(); if (all.includes(t)) focused = { item: t, at: all.indexOf(t) }; });
    this.observe(this, { childList: true }, (records) => {
      // A bar item added or replaced by a script: its menu looks its trigger up again (ui-menu does on a set of `for`, even to the id it has).
      for (const rec of records) for (const n of rec.addedNodes) if (n instanceof HTMLElement && isItem(n) && n.parentElement === this) { const m = this.#menuOf(n); if (m) m.setAttribute('for', n.id); }
      if (!focused || focused.item.isConnected && focused.item.parentElement === this) return;
      const a = document.activeElement;
      if (a && a !== document.body) return;
      const all = this.#items(), on = (/** @type {HTMLElement} */ i) => !this.#off(i);
      const to = all.slice(focused.at).find(on) ?? all.slice(0, focused.at).reverse().find(on);
      focused = null;
      to?.focus();
    });
  }
}
