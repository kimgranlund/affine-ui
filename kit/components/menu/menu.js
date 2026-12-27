// @ts-check
/**
 * <ui-button id="file">File</ui-button>
 * <ui-menu for="file"><ui-menu-item value="new">New</ui-menu-item><hr><ui-menu-item value="close">Close</ui-menu-item></ui-menu>
 * The APG menu button and menu. The element is the menu: role menu, popover="auto", placed by CSS anchor positioning
 * (../../core/popup.js) under its trigger, the element whose id is `for`, or, for a submenu (a ui-menu inside a ui-menu-item),
 * at the end of that item (mirrored under :dir(rtl): from the trigger's right edge, a submenu to the left; under rtl the place its
 * fallbacks reach is read at the open, and again while it is open (D239), and marked :state(flush), :state(above) or :state(capped), which menu.css makes its own rule; left to right, a menu that
 * fits neither below nor above is marked capped, and above where it has more room, L-516). It holds ui-menu-item elements, hr separators and div role=group, and nothing in it is moved or copied.
 * `align="end"`: under its trigger the end edges line up, not the start edges (menu.css); a submenu and a menu at a point have no alignment.
 * A group may start with a label, a child marked data-part="label" (D166): set as a kicker, not an item (no focus, not in roving or typeahead), and it names its group
 * (aria-labelledby, written here unless the author named the group with aria-label or aria-labelledby, and taken back when the label leaves).
 *
 * `open` is a property only, and state, not a change key: it always says whether the menu is showing. setOpen(open), close() and
 * openAt(x, y) are actions on it and fire no beforechange. items() lists its own items for an agent.
 * The trigger: looked up by id in the menu's root node when the menu connects and whenever the `for` attribute is set, even to the
 * id it has; a trigger added or replaced in between is not found until then. It gets aria-haspopup="menu" (unless the author wrote one), aria-expanded
 * and aria-controls (../../core/disclosure.js); the menu gets aria-labelledby the trigger (unless the author named it).
 *   Activating the trigger (a click, or Enter or Space on a button) toggles the menu, open on the first item; Down opens on the
 *   first item, Up on the last. A submenu's trigger, its item: a click, Enter, Space or Right (Left under rtl) opens it on its first item.
 *   A trigger that is disabled (:disabled, isDisabled, disabled or aria-disabled="true") opens nothing.
 * openAt(x, y): opens at a point in viewport coordinates, its left edge there (its right edge under rtl), through the --popup-x and
 *   --popup-y channels, slid inside the viewport,
 *   with no anchor; :state(point). Focus goes back on close to what held it before.
 * Open: focus is on one of its own items (../../core/roving.js, focus mode, wrap; disabled items skipped): Up and Down, Home and End,
 * typeahead (../../core/typeahead.js; each menu its own, so a submenu's keys are its own). Enter on an item clicks it; Space on a
 * checkbox or radio item clicks it and the menu stays open, on any other item it is Enter. A click on an enabled item that holds no
 * submenu closes the whole chain of menus with focus on the root's trigger, unless a listener prevented the click. Right on an item
 * with a submenu opens it; Left in a submenu closes it with focus on its item (the two swapped under rtl, read by :dir() at each key). Escape, heard on the menu (bubbling, so a control
 * inside that handles its own Escape keeps it), closes this menu only, focus back on its trigger or item, and is prevented, so an open
 * modal dialog stays open. Tab closes the whole chain: focus goes to the root's trigger, and the Tab moves on from there.
 * A press outside, or focus leaving the menu, its trigger and its submenus, closes it (../../core/dismiss.js, escape off; the
 * browser's light dismiss of popover="auto" too). A pointer moving over an enabled item focuses it.
 * A mouse resting on an item with a submenu opens the submenu (OPEN_AFTER) and leaves focus on the item: a click, Enter or Right then moves into it. On its way to an open
 * submenu the pointer may cross the items between: while it is inside the triangle from where it left the submenu's item to the submenu's near side they take no focus, so it stays open; stopped there (GIVE_UP_AFTER) the item under it takes over.
 */
import { UIElement } from '../../core/element.js';
import { signal, untracked } from '../../core/signals.js';
import { anchorPopup, showPopup, onToggle, stepWidth, followRoom } from '../../core/popup.js';
import { roving, drawnIn, disabledOf } from '../../core/roving.js';
import { typeahead } from '../../core/typeahead.js';
import { disclosure } from '../../core/disclosure.js';
import { dismissable } from '../../core/dismiss.js';

let serial = 0;
/** How long a mouse stays on an item before its submenu opens, in ms: long enough that a pointer passing down the menu opens none, short enough to feel at once. An input. */
const OPEN_AFTER = 100;
/** How long a pointer that was heading for an open submenu may rest on another item before that item takes over, in ms: a slow hand's pause on the way. An input. */
const GIVE_UP_AFTER = 300;
/** Whether going from `a` to `b` heads for the box: `a` lies beside it, and `b` inside the triangle from `a` to the two ends of the box's near side. @param {{ x: number, y: number }} a @param {{ x: number, y: number }} b @param {DOMRect} box */
const headsFor = (a, b, box) => {
  const side = a.x <= box.left ? box.left : a.x >= box.right ? box.right : null;
  if (side === null || side === a.x) return false;
  const t = (b.x - a.x) / (side - a.x); // how far across, 0 at a, 1 at the box's side
  return t > 0 && t <= 1 && b.y >= a.y + (box.top - a.y) * t && b.y <= a.y + (box.bottom - a.y) * t;
};
/** The states #pin writes at the open and after, the place its fallbacks would reach (menu.css): flush and above under rtl, capped (with above) in both directions. */
const PINS = ['flush', 'above', 'capped'];
/** @param {Element} el @param {string} name @param {string | null} value */
const put = (el, name, value) => { if (el.getAttribute(name) !== value) { if (value === null) el.removeAttribute(name); else el.setAttribute(name, value); } };
/** @param {Element} t */
const off = (t) => t.matches(':disabled') || /** @type {any} */ (t).isDisabled === true || /** @type {any} */ (t).disabled === true || t.getAttribute('aria-disabled') === 'true';
/** @param {Element} el */
const isItem = (el) => el.localName === 'ui-menu-item';

export class UIMenu extends UIElement {
  static role = 'menu';
  static props = {
    for: String,
    flush: Boolean,
    open: { type: Boolean, attribute: false },
    side: { type: String, values: ['below', 'end'], default: 'below' },
    align: { type: String, values: ['start', 'end'], default: 'start' },
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js): `open` is state, not a change key, so there is no `key`. */
  static agent = Object.freeze({ component: 'menu', state: Object.freeze(['open']), actions: Object.freeze(['setOpen', 'close']), items: 'items' });

  #open = signal(false);
  /** Where focus starts when it opens: the first or the last enabled item, or nowhere new (a submenu a resting pointer opened: focus stays on its item). */
  #start = /** @type {'first' | 'last' | 'none'} */ ('first');
  /** A point from openAt, null when anchored. @type {{ x: number, y: number } | null} */
  #point = null;
  /** What held focus when it was opened at a point. @type {HTMLElement | null} */
  #before = null;
  /** The trigger, resolved from `for` or the parent item. */
  #trigger = signal(/** @type {HTMLElement | null} */ (null));
  /** True while Space clicks a checkbox or radio item: that click keeps the menu open. */
  #keep = false;

  /** The item that holds this menu, if it is a submenu. @returns {HTMLElement | null} */
  get parentItem() { const p = this.parentElement; return p && isItem(p) ? p : null; }
  /** The menu that holds this one, if any. @returns {UIMenu | null} */
  get parentMenu() { return /** @type {UIMenu | null} */ (this.parentItem?.closest('ui-menu') ?? null); }

  /** Its own items, in order: children, and children of a div role=group; not a submenu's, and none that is not drawn (its own hidden, or a group's). @returns {HTMLElement[]} */
  #items() {
    return /** @type {HTMLElement[]} */ ([...this.querySelectorAll(':scope > ui-menu-item, :scope > [role="group"] > ui-menu-item')].filter((i) => drawnIn(this, i)));
  }
  /** The item of this menu an event is on: the nearest item or menu round the target, when it is an item of this one. A target on a submenu's own box (its padding, a separator, a group) is no item of either menu. @param {EventTarget | null} t @returns {HTMLElement | null} */
  #own(t) { const near = t instanceof Element ? t.closest('ui-menu-item, ui-menu') : null; return near && isItem(near) && near.closest('ui-menu') === this ? /** @type {HTMLElement} */ (near) : null; }
  /** @param {HTMLElement} i */
  #off(i) { return disabledOf(i); }

  /** Whether it is showing. Setting it does nothing while its trigger is disabled. */
  get open() { return this.#open.value; }
  set open(open) {
    const t = this.#trigger.peek();
    if (open && t && off(t)) return;
    if (!open) { this.#hide(); return; }
    if (this.#open.peek()) return;
    this.#point = null;
    this.#start = 'first';
    this.#open.value = true;
  }

  /** An action: opens or closes it. @param {boolean} open @returns {boolean} True if it changed. */
  setOpen(open) { const was = this.#open.peek(); this.open = open; return this.#open.peek() !== was; }
  /** An action: closes it. @returns {boolean} True if it changed. */
  close() { return this.setOpen(false); }
  /** Opens at a point in viewport coordinates, with no anchor. @param {number} x @param {number} y */
  openAt(x, y) {
    if (this.#open.peek()) this.#hide();
    this.#point = { x, y };
    this.#before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.#start = 'first';
    this.#open.value = true;
  }
  /** What an agent may choose among. @returns {{ value: string, label: string, disabled?: boolean }[]} */
  items() {
    return this.#items().map((i) => { const a = /** @type {any} */ (i), label = a.label ?? (i.textContent ?? '').trim(); return { value: a.value || label, label, ...(this.#off(i) && { disabled: true }) }; });
  }

  /** Hides now, not at the next effect run: a Tab about to move focus must not find an item. */
  #hide() { if (this.matches(':popover-open')) this.hidePopover(); this.#open.value = false; }
  /** Where focus goes when this menu closes by a key. @returns {HTMLElement | null} */
  #back() { return this.#point ? this.#before : this.#trigger.peek(); }
  /** Closes this menu, focus first on `to`. @param {HTMLElement | null} to */
  #closeTo(to) { if (to?.isConnected) to.focus(); this.#hide(); }
  /** The outermost open menu of this chain. @returns {UIMenu} */
  #root() { let m = /** @type {UIMenu} */ (this); for (let p = m.parentMenu; p; p = p.parentMenu) m = p; return m; }
  /** Closes the whole chain, focus on the root's trigger (or what held focus before openAt). */
  closeAll() { const root = this.#root(); root.#closeTo(root.#back()); }
  /** After an item's click: closes the chain, and focuses the root's trigger only while focus is still in the chain (a listener on the item may have moved it on). */
  #closeAfterClick() {
    const root = this.#root(), a = document.activeElement;
    if (!a || a === document.body || root.contains(a)) root.#closeTo(root.#back()); else root.#hide();
  }

  /** @param {HTMLElement} item */
  #focus(item) { item.focus(); }

  connected() {
    put(this, 'popover', 'auto');
    if (!this.id) this.id = `ui-menu-${++serial}`;

    // Its side: the attribute's, else end for a submenu.
    this.effect(() => { const side = this.side; this.state('end', this.hasAttribute('side') ? side === 'end' : !!this.parentItem); });

    // A group's label names it (D166), unless the author named the group; the name is taken back when the label leaves.
    const named = new WeakMap();
    const nameGroups = () => {
      for (const group of this.querySelectorAll(':scope > [role="group"]')) {
        const label = group.querySelector(':scope > [data-part="label"]'), ours = named.get(group);
        if (label && !group.hasAttribute('aria-label') && (!group.hasAttribute('aria-labelledby') || ours)) {
          if (!label.id) label.id = `ui-menu-label-${++serial}`;
          put(group, 'aria-labelledby', label.id); named.set(group, label.id);
        } else if (ours && !label) { if (group.getAttribute('aria-labelledby') === ours) group.removeAttribute('aria-labelledby'); named.delete(group); }
      }
    };
    this.effect(() => { nameGroups(); });
    this.observe(this, { childList: true, subtree: true }, nameGroups);

    // The trigger and its wiring.
    this.effect(() => { this.for; untracked(() => this.#resolve()); });
    this.effect(() => {
      const t = this.#trigger.value;
      if (!t) return;
      return untracked(() => {
        const abort = new AbortController();
        const sub = !!this.parentItem;
        const authorPopup = t.hasAttribute('aria-haspopup');
        if (!authorPopup) put(t, 'aria-haspopup', 'menu');
        if (!t.id) t.id = `ui-menu-trigger-${++serial}`;
        const authorName = this.hasAttribute('aria-label') || (this.hasAttribute('aria-labelledby') && this.getAttribute('aria-labelledby') !== t.id);
        if (!authorName) put(this, 'aria-labelledby', t.id);
        const stop = disclosure(t, {
          target: this,
          open: () => this.#open.value,
          toggle: (event) => {
            if (sub && (!(event.target instanceof Element) || event.target.closest('ui-menu-item, ui-menu') !== t)) return;
            if (off(t)) return;
            // A press on the trigger of an open menu: the light dismiss has hidden it at the release, but `open` follows only at its
            // toggle event, a task later, so it still reads true here and the click closes, not reopens.
            const was = this.#open.peek();
            if (sub) {
              if (!was) { this.#openOn('first'); return; }
              // The same for an open submenu: the press on its item, outside its box, has hidden it. It is shown again where it stood (its anchor and its layer are still set).
              if (!this.matches(':popover-open')) showPopup(this).catch(() => {});
              this.#items().find((i) => !this.#off(i))?.focus();
              return;
            }
            if (was) this.#hide(); else this.#openOn('first');
          },
        });
        t.addEventListener('keydown', (/** @type {KeyboardEvent} */ event) => {
          if (event.target !== t || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || off(t)) return;
          const k = event.key;
          // A submenu opens on the side it is drawn: Right, or Left under rtl (its own :dir(), as its CSS reads it).
          if (sub ? k !== (this.matches(':dir(rtl)') ? 'ArrowLeft' : 'ArrowRight') : k !== 'ArrowDown' && k !== 'ArrowUp') return;
          event.preventDefault();
          event.stopPropagation();
          this.#openOn(k === 'ArrowUp' ? 'last' : 'first');
        }, abort);
        return () => {
          abort.abort();
          stop();
          if (!authorPopup && t.getAttribute('aria-haspopup') === 'menu') t.removeAttribute('aria-haspopup');
          if (!authorName && this.getAttribute('aria-labelledby') === t.id) this.removeAttribute('aria-labelledby');
        };
      });
    });

    // Focus among its own items, and typeahead.
    this.use(roving, { items: () => this.#items(), orientation: 'vertical', wrap: true, page: 0, mode: 'focus', disabled: (/** @type {HTMLElement} */ i) => this.#off(i) });
    this.use(typeahead, { items: () => this.#items(), disabled: (/** @type {HTMLElement} */ i) => this.#off(i), onMatch: (/** @type {HTMLElement} */ i) => this.#focus(i) });

    // Open: show, anchor or place at the point, take Escape-less dismissal, focus the start item.
    this.effect(() => {
      if (!this.#open.value) return;
      return untracked(() => {
        const point = this.#point, anchor = point ? null : this.#trigger.peek();
        let release = () => {};
        if (point) { this.style.setProperty('--popup-x', `${point.x}px`); this.style.setProperty('--popup-y', `${point.y}px`); this.state('point', true); }
        else if (anchor?.isConnected) release = anchorPopup(this, anchor);
        // A submenu steps off its item by its parent menu's own padding and border (each list knows its own), read here and written for the CSS as --popup-x.
        const parent = this.parentItem?.closest('ui-menu');
        if (!point && parent && this.matches(':state(end)')) { const cs = getComputedStyle(parent), side = this.matches(':dir(rtl)') ? 'Right' : 'Left', v = `${parseFloat(cs[`padding${side}`]) + parseFloat(cs[`border${side}Width`])}px`; if (this.style.getPropertyValue('--popup-x') !== v) this.style.setProperty('--popup-x', v); }
        showPopup(this).catch(() => {});
        if (!this.matches(':popover-open')) { release(); this.#endPoint(); this.#open.value = false; return; }
        stepWidth(this);
        // Under rtl its fallbacks' place becomes its own rule (menu.css): read where they put it and mark it, so no fallback is in use.
        // Left to right only a menu that covers its trigger is marked (capped, and above where it has more room; L-516).
        const pinned = !point && !!anchor && !this.matches(':state(end)');
        if (pinned) this.#pin(/** @type {HTMLElement} */ (anchor));
        const unfollow = pinned ? followRoom(this, /** @type {HTMLElement} */ (anchor), () => this.#pin(/** @type {HTMLElement} */ (anchor))) : null;
        if (point) {
          const r = this.getBoundingClientRect(), w = document.documentElement.clientWidth, h = document.documentElement.clientHeight;
          // Under rtl its right edge is at the point, so it runs to the left of it (its own :dir(), as its CSS reads it).
          const from = this.matches(':dir(rtl)') ? point.x - r.width : point.x;
          const x = Math.max(0, Math.min(from, w - r.width)), y = Math.max(0, Math.min(point.y, h - r.height));
          if (x !== point.x) this.style.setProperty('--popup-x', `${x}px`);
          if (y !== point.y) this.style.setProperty('--popup-y', `${y}px`);
        }
        const undismiss = dismissable(this, { anchor: anchor ?? undefined, escape: false, onDismiss: () => this.#hide() });
        const on = this.#items().filter((i) => !this.#off(i));
        const first = this.#start === 'none' ? null : this.#start === 'last' ? on.at(-1) : on[0];
        if (first) this.#focus(first);
        return () => {
          unfollow?.();
          undismiss();
          release();
          if (this.matches(':popover-open')) this.hidePopover();
          if (pinned) for (const p of PINS) this.state(p, false);
          // Only the point it opened at: openAt() on an open menu has already put its own.
          if (this.#point === point) this.#endPoint();
        };
      });
    });
    // `align` changed while it is open: its marks are read against the edge it keeps now.
    this.effect(() => { this.align; untracked(() => { const t = this.#trigger.peek(); if (t && !this.#point && this.matches(':popover-open') && !this.matches(':state(end)')) this.#pin(t); }); });
    // The browser hides it (light dismiss, a parent menu closing, another auto popover): `open` follows.
    this.use(() => onToggle(this, (open) => { if (!open && this.#open.peek()) this.#open.value = false; }));
    this.effect(() => { this.state('open', this.#open.value); const item = this.parentItem; if (item && 'state' in item) /** @type {any} */ (item).state('expanded', this.#open.value); });

    // Keys on its own items. A key on a submenu's item bubbles through here too: #own leaves it alone.
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      const item = this.#own(event.target);
      if (!item || event.target !== item || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const k = event.key;
      if (k === 'Enter' || k === ' ') {
        event.preventDefault();
        if (event.repeat) return;
        this.#keep = k === ' ' && !!(/** @type {any} */ (item).checkable) && !(/** @type {any} */ (item).submenu);
        try { item.click(); } finally { this.#keep = false; }
      } else if (k === 'Escape') {
        event.preventDefault();
        this.#closeTo(this.#back());
      } else if (k === (this.matches(':dir(rtl)') ? 'ArrowRight' : 'ArrowLeft') && this.parentItem) {
        event.preventDefault();
        this.#closeTo(this.parentItem);
      } else if (k === 'Tab') {
        this.closeAll();
      }
    });
    // A click on one of its enabled items that holds no submenu closes the chain, unless it was prevented or Space keeps it open.
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      const item = this.#own(event.target);
      if (!item || this.#off(item) || /** @type {any} */ (item).submenu || event.defaultPrevented || this.#keep) return;
      this.#closeAfterClick();
    });
    // The pointer moving over an enabled item focuses it; a press on the menu's own padding or a separator keeps focus where it is.
    // A mouse resting on an item opens its submenu; one heading for an open submenu keeps it open across the items between (`from` is the last place an item took focus from).
    let resting = 0, aiming = 0, waits = /** @type {HTMLElement | null} */ (null), from = /** @type {{ x: number, y: number } | null} */ (null);
    const stop = () => { clearTimeout(resting); clearTimeout(aiming); resting = aiming = 0; waits = null; };
    const here = (/** @type {HTMLElement} */ item) => this.#open.peek() && item.isConnected && !this.#off(item) && item.matches(':hover');
    const rest = (/** @type {HTMLElement} */ item) => {
      const sub = /** @type {any} */ (item).submenu;
      if (waits === item || !(sub instanceof UIMenu) || sub.open) return;
      waits = item;
      resting = setTimeout(() => { waits = null; if (here(item) && document.activeElement === item && !sub.open) { sub.#point = null; sub.#start = 'none'; sub.#open.value = true; } }, OPEN_AFTER);
    };
    this.listen(this, 'pointerleave', () => { stop(); from = null; });
    this.listen(this, 'keydown', stop, { capture: true });
    this.effect(() => { if (!this.#open.value) { stop(); from = null; } });
    this.use(() => stop);
    this.listen(this, 'pointermove', (/** @type {PointerEvent} */ event) => {
      // A mouse that did not move (the menu opened or scrolled under a resting pointer) is not a move, as for ui-option.
      if (event.pointerType === 'mouse' && event.movementX === 0 && event.movementY === 0) return;
      const item = this.#own(event.target), was = from, at = { x: event.clientX, y: event.clientY };
      if (item !== waits) stop(); else clearTimeout(aiming);
      if (!item || this.#off(item)) { from = at; return; }
      const take = () => { from = at; if (document.activeElement !== item) this.#focus(item); if (event.pointerType === 'mouse') rest(item); };
      if (event.pointerType === 'mouse' && was) {
        const open = this.#items().find((i) => i !== item && /** @type {any} */ (i).submenu?.open);
        if (open && headsFor(was, at, /** @type {any} */ (open).submenu.getBoundingClientRect())) { aiming = setTimeout(() => { if (here(item)) take(); }, GIVE_UP_AFTER); return; }
      }
      take();
    });
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => { if (event.target instanceof Element && event.target.closest('ui-menu') === this && !this.#own(event.target)) event.preventDefault(); });
    // The focused item removed while open: focus goes to the enabled item now at its place, else the last one before it.
    let focused = /** @type {{ item: HTMLElement, at: number } | null} */ (null);
    this.listen(this, 'focusin', (/** @type {FocusEvent} */ event) => { const item = this.#own(event.target); if (item && event.target === item) focused = { item, at: this.#items().indexOf(item) }; });
    this.observe(this, { childList: true, subtree: true }, () => {
      if (!focused || focused.item.isConnected && this.contains(focused.item) || !this.#open.peek()) return;
      const a = document.activeElement;
      if (a && a !== document.body && this.#root().contains(a)) return;
      const all = this.#items(), on = (/** @type {HTMLElement} */ i) => !this.#off(i);
      const to = all.slice(focused.at).find(on) ?? all.slice(0, focused.at).reverse().find(on);
      focused = null;
      to?.focus();
    });
  }

  /** Opens on its first or last enabled item, or moves there when it is open already. @param {'first' | 'last'} start */
  #openOn(start) {
    this.#point = null;
    this.#start = start;
    if (this.#open.peek()) { const on = this.#items().filter((i) => !this.#off(i)); (start === 'last' ? on.at(-1) : on[0])?.focus(); return; }
    this.#open.value = true;
  }

  /** Looks the trigger up again: its parent item, else the element whose id is `for` in its root node. */
  #resolve() {
    const id = this.for, item = this.parentItem;
    const t = item ?? (id ? /** @type {HTMLElement | null} */ (/** @type {Document} */ (this.getRootNode()).getElementById?.(id) ?? null) : null);
    if (this.#trigger.peek() !== t) this.#trigger.value = t;
  }

  /** Setting `for`, even to the id it has, looks the trigger up again: one added or replaced since is found. @param {string} attribute @param {string | null} before @param {string | null} text */
  attributeChangedCallback(attribute, before, text) {
    super.attributeChangedCallback(attribute, before, text);
    if (attribute === 'for' && this.isConnected) this.#resolve();
  }

  /** At the open, and again while it is open (followRoom, D239): where its fallbacks put it against its trigger, as states (menu.css turns each into its own rule). Under rtl, flush: its right edge is not
   * the trigger's; above: it ends above the trigger's top. In both directions, capped: it fits neither side, so a fallback slid it over its trigger; it takes
   * the side with more room instead, above with above, running to the viewport's edge there (L-516); so does one that runs past the viewport's top or bottom. @param {HTMLElement} anchor */
  #pin(anchor) {
    for (const p of PINS) this.state(p, false);
    const a = anchor.getBoundingClientRect(), m = this.getBoundingClientRect(), h = document.documentElement.clientHeight;
    const above = m.bottom <= a.top + 0.5, below = m.top >= a.bottom - 0.5, rtl = this.matches(':dir(rtl)');
    const seen = a.bottom > 0 && a.top < h; // a trigger scrolled out of view has no side to take
    const capped = seen && ((!above && !below) || m.top < -0.5 || m.bottom > h + 0.5);
    // Capped, flush is also read from its width: where no try fit, its base place runs past the left edge (L-519).
    // With align="end" the edge it keeps is the left one, and it is flush with the right.
    const end = this.align === 'end', w = document.documentElement.clientWidth;
    if (rtl) this.state('flush', end ? Math.abs(m.left - a.left) > 0.5 || (capped && m.width > w - a.left + 0.5) : Math.abs(m.right - a.right) > 0.5 || (capped && m.width > a.right + 0.5));
    this.state('capped', capped);
    this.state('above', capped ? a.top > h - a.bottom : rtl && above && !below);
  }

  #endPoint() {
    if (!this.#point) return;
    this.#point = null;
    this.style.removeProperty('--popup-x');
    this.style.removeProperty('--popup-y');
    this.state('point', false);
  }

  /** A move within one task is a disconnect and a connect, and the browser hides a popover that is removed: close at once. */
  disconnectedCallback() { this.#open.value = false; super.disconnectedCallback(); }
}
