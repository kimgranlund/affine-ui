// @ts-check
/**
 * <ui-tree aria-label="Files" value="readme">
 *   <ui-tree-item value="docs">Docs<div data-part="group"><ui-tree-item value="guide">Guide</ui-tree-item></div></ui-tree-item>
 *   <ui-tree-item value="readme">Readme</ui-tree-item>
 * </ui-tree>
 * The APG tree view, single-select. The tree holds the value and the active item and provides both (TreeContext); each
 * ui-tree-item consumes them and holds its own `expanded`. An item's child items sit in an author [data-part=group].
 *
 * Focus stays on the tree, its one tab stop: roving() (../../core/roving.js) in active mode, no wrap, over the visible items
 * (an item is visible when no item above it is collapsed and none, itself included, is `hidden`), skipping disabled ones. The
 * active item carries :state(active) and the tree's aria-activedescendant names it (an id is written on an item that has none).
 * With no active item yet, or one that left, is hidden or is disabled, the active item is the nearest visible item above a
 * hidden one, else the selected one, else the first enabled visible one.
 *   Down, Up, Home, End        roving(): the next, previous, first and last visible enabled item; never wrapping.
 *   Right (Left under rtl)     a closed parent opens; an open parent moves to its first enabled child; a leaf does nothing.
 *   Left (Right under rtl)     an open parent closes; any other item moves to its parent, when that is enabled.
 *   Enter, Space               select the active item: value becomes its value.
 *   a printable key            typeahead() (../../core/typeahead.js) over the visible items, by each item's own label.
 *   a click on a row           makes its item active and selects it; on a parent's toggle part it opens or closes it instead.
 *                              A pointer's click is placed by its height, so one in a group's indent beside a child is on
 *                              the child's row. Every way the active item changes scrolls its row into view (each scrolling
 *                              box around it, then the page), by the least that shows it.
 * :state(empty) while no item can be active (none, or none enabled): the tree then draws the focus ring on itself.
 * Values change only through the change path (UIElement.proposeChange, ../../core/element.js):
 *   the tree's `value`         Enter, Space or a click: reason `item-press` and the event; select(value) and setValue(value or
 *                              label), the actions: reason `imperative`, no event. A disabled item is never selected.
 *   an item's `expanded`       Right, Left or a click on its toggle part: proposed on the item, reason `press` and the event;
 *                              its toggle(), expand() and collapse() actions: reason `imperative` (../tree-item/tree-item.js).
 *   An item's beforechange, input and change bubble through its parent items and the tree, so the tree's `change` also
 *   hears an item open or close: read event.target.
 * While the tree is disabled it has no tab stop and nothing moves, opens or selects; every item reads as disabled.
 * aria-level, aria-setsize and aria-posinset are written on every item, and role="group" on a group part with no role,
 * at connect and whenever items or groups are added, removed or hidden (a MutationObserver on the tree).
 * A property write fires nothing.
 */
import { UIElement } from '../../core/element.js';
import { createContext } from '../../core/context.js';
import { signal } from '../../core/signals.js';
import { roving } from '../../core/roving.js';
import { typeahead } from '../../core/typeahead.js';
import { tabStop } from '../shared.js';

/**
 * @typedef {{ value: import('../../core/signals.js').Signal<string>, active: { readonly value: HTMLElement | null },
 *   disabled: { readonly value: boolean }, tick: { readonly value: number } }} Tree
 * @type {import('../../core/context.js').Context<Tree | null>}
 */
export const TreeContext = createContext('tree', null);

let made = 0;

/** Sets or removes an attribute, only when it differs. @param {Element} el @param {string} name @param {string | null} value */
const attr = (el, name, value) => {
  if (el.getAttribute(name) === value) return;
  if (value === null) el.removeAttribute(name); else el.setAttribute(name, value);
};

/** An item's own label: its text, without its parts (the toggle and the group). @param {Element} item */
export const labelOf = (item) => [...item.childNodes].filter((n) => !(n instanceof Element && n.hasAttribute('data-part'))).map((n) => n.textContent).join('').trim();

/** The height of an item's own row: its ground, the ::before. @param {Element} item */
const rowHeight = (item) => parseFloat(getComputedStyle(item, '::before').height) || item.getBoundingClientRect().height;

/**
 * Scrolls each scrolling box around an item, and then the page, by the least that puts its row inside: what select.js's
 * #reveal does for its list. @param {HTMLElement} item
 */
const reveal = (item) => {
  const h = rowHeight(item);
  for (let box = item.parentElement; box; box = box.parentElement) {
    const o = getComputedStyle(box).overflowY;
    if (box === document.documentElement || box === document.body || !['auto', 'scroll'].includes(o) || box.scrollHeight <= box.clientHeight) continue;
    const b = box.getBoundingClientRect(), r = item.getBoundingClientRect();
    const top = b.top + box.clientTop, bottom = top + box.clientHeight;
    if (r.top < top) box.scrollTop += r.top - top;
    else if (r.top + h > bottom) box.scrollTop += r.top + h - bottom;
  }
  const r = item.getBoundingClientRect();
  if (r.top < 0) window.scrollBy(0, r.top);
  else if (r.top + h > window.innerHeight) window.scrollBy(0, r.top + h - window.innerHeight);
};

export class UITree extends UIElement {
  static role = 'tree';
  static props = { value: String, disabled: Boolean };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). */
  static agent = Object.freeze({ component: 'tree', key: 'value', state: Object.freeze(['disabled']), actions: Object.freeze(['setValue', 'select']), items: 'items' });

  /** Bumped by the tree's MutationObserver: items and groups added, removed or hidden. */
  #tick = signal(0);
  /** The item a key, a click or an action last made active. @type {import('../../core/signals.js').Signal<HTMLElement | null>} */
  #active = signal(/** @type {HTMLElement | null} */ (null));

  /** Every item of this tree, in order, hidden ones included. @returns {HTMLElement[]} */
  #all() { return /** @type {HTMLElement[]} */ ([...this.querySelectorAll('ui-tree-item')].filter((i) => i.closest('ui-tree') === this)); }

  /** The item above this one, or null at the top level. @param {Element} item @returns {HTMLElement | null} */
  #parent(item) {
    const p = item.parentElement?.closest('ui-tree-item');
    return p && this.contains(p) ? /** @type {HTMLElement} */ (p) : null;
  }

  #off(/** @type {any} */ item) { return !!item.disabled || !!(/** @type {any} */ (this).disabled); }

  /** The items a person can reach now: no item above is collapsed, and neither it nor anything between it and the tree (a group part) is hidden. @returns {HTMLElement[]} */
  #visible() {
    this.#tick.value;
    return this.#all().filter((i) => {
      for (let e = /** @type {HTMLElement | null} */ (i); e && e !== this; e = e.parentElement) {
        if (e.hidden) return false;
        if (e !== i && e.localName === 'ui-tree-item' && !(/** @type {any} */ (e).expanded)) return false;
      }
      return true;
    });
  }

  /** The items, for an agent: [{ value, label, disabled }]. */
  items() {
    return this.#all().map((i) => {
      const item = /** @type {any} */ (i);
      return { value: item.value, label: labelOf(i), ...(item.disabled ? { disabled: true } : {}) };
    });
  }

  /** An action: selects the enabled item with this value, reason `imperative`. @param {string} value @returns {boolean} True if the value changed. */
  select(value) {
    const self = /** @type {any} */ (this);
    const hit = this.#all().find((i) => /** @type {any} */ (i).value === String(value) && !this.#off(i));
    if (self.disabled || !hit) return false;
    if (!this.proposeChange('value', String(value), { reason: 'imperative' })) return false;
    this.#moveTo(hit);
    return true;
  }

  /** An action: selects the enabled item whose value, or else whose label, is this. @param {string} valueOrLabel @returns {boolean} True if the value changed. */
  setValue(valueOrLabel) {
    const text = String(valueOrLabel);
    const on = this.#all().filter((i) => !this.#off(i));
    const hit = on.find((i) => /** @type {any} */ (i).value === text) ?? on.find((i) => labelOf(i) === text);
    return hit ? this.select(/** @type {any} */ (hit).value) : false;
  }

  /** Proposes an item's `expanded`; true if it changed. @param {HTMLElement} item @param {boolean} open @param {Event} event */
  #expand(item, open, event) {
    if (this.#off(item) || !item.querySelector(':scope > [data-part="group"]')) return false;
    return /** @type {any} */ (item).proposeChange('expanded', open, { reason: 'press', event });
  }

  /** Makes an item the active one and scrolls its row into view. @param {HTMLElement} item */
  #moveTo(item) {
    this.#active.value = item;
    reveal(item);
  }

  /** The visible item whose row is at this height on the screen, or null. @param {number} y */
  #rowAt(y) {
    return this.#visible().find((i) => { const top = i.getBoundingClientRect().top; return y >= top && y < top + rowHeight(i); }) ?? null;
  }

  /** Selects an item from a gesture. @param {HTMLElement} item @param {Event} event */
  #pick(item, event) {
    if (this.#off(item)) return;
    this.proposeChange('value', /** @type {any} */ (item).value, { reason: 'item-press', event });
  }

  connected() {
    const self = /** @type {any} */ (this);
    // Items and groups added, removed or hidden re-run what reads #tick. It watches no attribute the tree or an item writes.
    this.use((/** @type {HTMLElement} */ root) => {
      const observer = new MutationObserver(() => { this.#tick.value++; });
      observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'data-part'] });
      return () => observer.disconnect();
    });

    const current = this.computed(() => {
      const vis = this.#visible(), on = vis.filter((i) => !this.#off(i));
      let a = this.#active.value;
      while (a && !vis.includes(a)) a = this.#parent(a);
      if (a && on.includes(a)) return a;
      return on.find((i) => self.value !== '' && /** @type {any} */ (i).value === self.value) ?? on[0] ?? null;
    });

    this.provide(TreeContext, {
      value: this.prop('value'),
      active: current,
      disabled: this.computed(() => !!self.disabled),
      tick: this.#tick,
    });

    this.effect(() => tabStop(this, !!self.disabled));
    this.effect(() => { this.internals.ariaDisabled = self.disabled ? 'true' : null; });
    this.effect(() => { this.state('disabled', !!self.disabled); });
    this.effect(() => { this.state('empty', !current.value); });
    // aria-activedescendant names the active item; an item with no id is given one.
    this.effect(() => {
      const a = current.value;
      if (a && !a.id) a.id = `ui-tree-item-${++made}`;
      attr(this, 'aria-activedescendant', a ? a.id : null);
    });
    // The structure: each item's level, set size and position among its siblings, and role="group" on a bare group part.
    this.effect(() => {
      this.#tick.value;
      const all = this.#all().filter((i) => !i.hidden);
      /** @type {Map<HTMLElement | null, HTMLElement[]>} */
      const siblings = new Map();
      for (const i of all) { const p = this.#parent(i); siblings.set(p, [...(siblings.get(p) ?? []), i]); }
      for (const i of all) {
        let level = 1;
        for (let p = this.#parent(i); p; p = this.#parent(p)) level++;
        const set = /** @type {HTMLElement[]} */ (siblings.get(this.#parent(i)));
        attr(i, 'aria-level', String(level));
        attr(i, 'aria-setsize', String(set.length));
        attr(i, 'aria-posinset', String(set.indexOf(i) + 1));
      }
      for (const i of this.#all()) {
        const g = i.querySelector(':scope > [data-part="group"]');
        if (g && !g.hasAttribute('role')) g.setAttribute('role', 'group');
      }
    });

    this.use(roving, {
      items: () => this.#visible(),
      orientation: 'vertical', wrap: false, page: 0, mode: 'active',
      disabled: (/** @type {HTMLElement} */ i) => this.#off(i),
      active: { get: () => current.value, set: (/** @type {HTMLElement} */ i) => { this.#moveTo(i); } },
    });
    this.use(typeahead, {
      items: () => this.#visible(),
      current: () => current.value,
      label: labelOf,
      disabled: (/** @type {HTMLElement} */ i) => this.#off(i),
      onMatch: (/** @type {HTMLElement} */ i) => { this.#moveTo(i); },
    });

    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.defaultPrevented || event.target !== this || event.altKey || event.ctrlKey || event.metaKey) return;
      const k = event.key, rtl = getComputedStyle(this).direction === 'rtl';
      const open = k === (rtl ? 'ArrowLeft' : 'ArrowRight'), close = k === (rtl ? 'ArrowRight' : 'ArrowLeft');
      if (!open && !close && k !== 'Enter' && k !== ' ') return;
      event.preventDefault();
      const item = current.value;
      if (!item || this.#off(item)) return;
      const parent = !!item.querySelector(':scope > [data-part="group"]'), expanded = !!(/** @type {any} */ (item).expanded);
      if (k === 'Enter' || k === ' ') this.#pick(item, event);
      else if (open && parent && !expanded) this.#expand(item, true, event);
      else if (open && parent) {
        const child = this.#visible().find((i) => this.#parent(i) === item && !this.#off(i));
        if (child) this.#moveTo(child);
      } else if (close && parent && expanded) this.#expand(item, false, event);
      else if (close) {
        const up = this.#parent(item);
        if (up && !this.#off(up)) this.#moveTo(up);
      }
    });

    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      const t = /** @type {Element} */ (event.target);
      if (t.closest?.('ui-tree') !== this) return;
      // A pointer's click is placed by its height: a click in a group's indent, beside a child, is on the child's row. A click
      // with no pointer (a script's click(), assistive technology) is on the item it was dispatched to.
      const item = event.detail > 0 ? this.#rowAt(event.clientY) : /** @type {HTMLElement | null} */ (t.closest('ui-tree-item'));
      if (!item || this.#off(item)) return;
      this.#moveTo(item);
      const toggle = item.querySelector(':scope > [data-part="toggle"]');
      const b = toggle?.getBoundingClientRect();
      const onToggle = event.detail > 0 ? !!b && event.clientX >= b.left && event.clientX < b.right && event.clientY >= b.top && event.clientY < b.bottom : !!toggle && toggle.contains(t);
      if (onToggle && item.querySelector(':scope > [data-part="group"]')) this.#expand(item, !(/** @type {any} */ (item).expanded), event);
      else this.#pick(item, event);
    });
  }
}
