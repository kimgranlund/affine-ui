// @ts-check
/**
 * <ui-tabs aria-label="Settings" value="general">
 *   <div data-part="list"><ui-tab value="general">General</ui-tab><ui-tab value="privacy">Privacy</ui-tab></div>
 *   <ui-tab-panel value="general">…</ui-tab-panel><ui-tab-panel value="privacy">…</ui-tab-panel>
 * </ui-tabs>
 * A sibling of the disclosure views (docs/loops/parity/plan.md, F3): the APG Tabs pattern with automatic activation. The tabs
 * element holds the value and provides the selected tab and the shown panel (TabsContext); each ui-tab and ui-tab-panel
 * consumes them. Neither imports the other's class.
 *
 * Parts, all the author's: a [data-part=list] child, which gets role="tablist" (unless it has a role) and the element's name,
 * holding the ui-tab elements; then the ui-tab-panel elements, direct children. A panel belongs to the tab with its `value`.
 * Tabs and panels of a ui-tabs nested in a panel are never this one's.
 * A tab is drawn when neither it nor anything between it and the list is `hidden`. Only drawn tabs are focused, selected or
 * reached by a key; a disabled tab (or every tab, while the element is disabled) is skipped and never selected.
 *
 * The selected tab: the drawn, enabled tab whose value is `value`, else the first drawn, enabled tab, else none. The `value`
 * property reads the selected tab's value (what was written when there is no such tab); a write is kept, so a tab that later
 * matches is selected. The panel of the selected tab is shown; every other panel of this element is `hidden`. A tab removed,
 * hidden or disabled, or a tab added, moves the selection by the same rule, silently.
 * Focus is roving() (../../core/roving.js) in focus mode: one tab stop, the selected tab; Left and Right (swapped under
 * `direction: rtl`) move to the previous and next enabled drawn tab, wrapping; Home and End to the first and last. A move
 * selects the tab it lands on (automatic activation); a refused move leaves focus on that tab and the selection, its panel and
 * the tab stop where they were. Tab from the selected tab goes to its panel (ui-tab-panel is a tab stop).
 * Every way the selected tab changes scrolls it into view inside the list, by the least that shows it; this never scrolls the
 * page (a key move's focus() is the browser's own, which may).
 * A pointer press on a tab focuses it without scrolling, and the click selects it.
 * The value changes only through the change path (UIElement.proposeChange, ../../core/element.js), key `value`:
 *   an arrow key, Home or End      beforechange with reason `list-navigation` and the key's event, then input and change;
 *   a click on a tab, or Enter or Space on one (ui-tab mounts `press`)   reason `item-press` and the event;
 *   select(value), setValue(value or label)   the actions a script or an agent calls: reason `imperative`, no event.
 * An action returns true if the value changed, false if disabled, unmatched, unchanged or refused. A property write fires nothing.
 * While disabled it has no tab stop among its tabs and nothing moves or selects; every tab reads as disabled.
 */
import { UIElement } from '../../core/element.js';
import { createContext } from '../../core/context.js';
import { signal } from '../../core/signals.js';
import { roving } from '../../core/roving.js';

/**
 * @typedef {{ selected: { readonly value: HTMLElement | null }, shown: { readonly value: HTMLElement | null },
 *   disabled: { readonly value: boolean } }} Tabs
 * @type {import('../../core/context.js').Context<Tabs | null>}
 */
export const TabsContext = createContext('tabs', null);

let made = 0;

/** Sets or removes an attribute, only when it differs. @param {Element} el @param {string} name @param {string | null} value */
const attr = (el, name, value) => {
  if (el.getAttribute(name) === value) return;
  if (value === null) el.removeAttribute(name); else el.setAttribute(name, value);
};

/** A tab's label: its text. @param {Element} tab */
const labelOf = (tab) => (tab.textContent ?? '').trim();

/** Scrolls the list, and only the list, by the least that shows the tab. Rects, so it holds under rtl. @param {HTMLElement} list @param {HTMLElement} tab */
const reveal = (list, tab) => {
  if (list.scrollWidth <= list.clientWidth && list.scrollHeight <= list.clientHeight) return;
  const b = list.getBoundingClientRect(), r = tab.getBoundingClientRect();
  const left = b.left + list.clientLeft, right = left + list.clientWidth;
  if (r.left < left) list.scrollLeft += r.left - left;
  else if (r.right > right) list.scrollLeft += r.right - right;
};

export class UITabs extends UIElement {
  static props = { value: String, disabled: Boolean };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). */
  static agent = Object.freeze({ component: 'tabs', key: 'value', state: Object.freeze(['disabled']), actions: Object.freeze(['setValue', 'select']), items: 'items' });

  /** Bumped by the element's MutationObserver: tabs and panels added, removed, hidden, disabled or given another value. */
  #tick = signal(0);

  /** @returns {HTMLElement | null} */
  get list() { return this.querySelector(':scope > [data-part="list"]'); }

  /** Every tab of this element, in order, drawn or not. @returns {HTMLElement[]} */
  #all() {
    this.#tick.value;
    const list = this.list;
    return list ? /** @type {HTMLElement[]} */ ([...list.querySelectorAll('ui-tab')].filter((t) => t.closest('ui-tabs') === this)) : [];
  }

  /** The tabs a person can reach: neither the tab nor anything between it and the element is hidden. @returns {HTMLElement[]} */
  #drawn() {
    return this.#all().filter((t) => { for (let e = /** @type {HTMLElement | null} */ (t); e && e !== this; e = e.parentElement) if (e.hidden) return false; return true; });
  }

  /** @param {any} tab */
  #off(tab) { return !!tab.disabled || !!(/** @type {any} */ (this)).disabled; }

  /** The panels of this element, direct children. @returns {HTMLElement[]} */
  #panels() { this.#tick.value; return /** @type {HTMLElement[]} */ ([...this.querySelectorAll(':scope > ui-tab-panel')]); }

  /** The selected tab, by the rule in the header. Reads signals, so an effect or computed that calls it follows it. @returns {HTMLElement | null} */
  #selected() {
    const raw = this.prop('value').value;
    const on = this.#drawn().filter((t) => !(/** @type {any} */ (t)).disabled);
    return on.find((t) => /** @type {any} */ (t).value === raw) ?? on[0] ?? null;
  }

  /** The selected tab's value, or what was written when no tab is selected. */
  get value() { const s = this.#selected(); return s ? /** @type {any} */ (s).value : this.prop('value').value; }
  set value(value) { this._write('value', value); }

  /** The tabs, for an agent: [{ value, label, disabled }], drawn ones only. */
  items() {
    return this.#drawn().map((t) => ({ value: /** @type {any} */ (t).value, label: labelOf(t), ...(/** @type {any} */ (t).disabled ? { disabled: true } : {}) }));
  }

  /** An action: selects the drawn, enabled tab with this value, reason `imperative`. @param {string} value @returns {boolean} True if the value changed. */
  select(value) {
    if (/** @type {any} */ (this).disabled || !this.#drawn().some((t) => /** @type {any} */ (t).value === String(value) && !this.#off(t))) return false;
    return this.proposeChange('value', String(value), { reason: 'imperative' });
  }

  /** An action: selects the drawn, enabled tab whose value, or else whose label, is this. @param {string} valueOrLabel @returns {boolean} True if the value changed. */
  setValue(valueOrLabel) {
    const text = String(valueOrLabel), on = this.#drawn().filter((t) => !this.#off(t));
    const hit = on.find((t) => /** @type {any} */ (t).value === text) ?? on.find((t) => labelOf(t) === text);
    return hit ? this.select(/** @type {any} */ (hit).value) : false;
  }

  connected() {
    const self = /** @type {any} */ (this);
    const list = this.list;
    this.use((/** @type {HTMLElement} */ root) => {
      const observer = new MutationObserver(() => { this.#tick.value++; });
      observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'value', 'disabled', 'data-part'] });
      return () => observer.disconnect();
    });
    const selected = this.computed(() => this.#selected());
    const shown = this.computed(() => {
      const s = selected.value;
      return s ? this.#panels().find((p) => /** @type {any} */ (p).value === /** @type {any} */ (s).value) ?? null : null;
    });
    this.provide(TabsContext, { selected, shown, disabled: this.computed(() => !!self.disabled) });
    this.effect(() => { this.state('disabled', !!self.disabled); });
    if (!list) return;

    // The list is the tablist, named as the element is: aria-labelledby or aria-label copied, unless the author named the list.
    if (!list.hasAttribute('role')) list.setAttribute('role', 'tablist');
    const named = list.hasAttribute('aria-label') || list.hasAttribute('aria-labelledby');
    if (!named) {
      const copy = () => {
        attr(list, 'aria-labelledby', this.getAttribute('aria-labelledby'));
        attr(list, 'aria-label', this.getAttribute('aria-labelledby') ? null : this.getAttribute('aria-label'));
      };
      copy();
      this.use(() => {
        const o = new MutationObserver(copy);
        o.observe(this, { attributes: true, attributeFilter: ['aria-label', 'aria-labelledby'] });
        return () => { o.disconnect(); list.removeAttribute('aria-label'); list.removeAttribute('aria-labelledby'); };
      });
    }

    // Each tab controls its panel, and each panel is labelled by its tab: ids are made where there are none.
    this.effect(() => {
      const panels = this.#panels();
      for (const t of this.#all()) {
        const p = panels.find((x) => /** @type {any} */ (x).value === /** @type {any} */ (t).value) ?? null;
        if (p && !t.id) t.id = `ui-tab-${++made}`;
        if (p && !p.id) p.id = `ui-tab-panel-${++made}`;
        attr(t, 'aria-controls', p ? p.id : null);
      }
      for (const p of panels) {
        const t = this.#all().find((x) => /** @type {any} */ (x).value === /** @type {any} */ (p).value) ?? null;
        if (t && !t.id) t.id = `ui-tab-${++made}`;
        attr(p, 'aria-labelledby', t ? t.id : null);
      }
    });

    // Every way the selected tab changes shows it inside the list.
    this.effect(() => { const s = selected.value; if (s) reveal(list, s); });

    this.use(roving, {
      items: () => this.#drawn(),
      orientation: 'horizontal', wrap: true, page: 0,
      disabled: (/** @type {HTMLElement} */ t) => this.#off(t),
      active: { get: () => selected.value },
      onMove: (/** @type {HTMLElement} */ t, /** @type {KeyboardEvent} */ event) => {
        this.proposeChange('value', /** @type {any} */ (t).value, { reason: 'list-navigation', event });
      },
    });

    /** The drawn tab of this element an event is on, or null. @param {Event} event */
    const tabOf = (event) => {
      const t = /** @type {Element} */ (event.target).closest?.('ui-tab');
      return t && this.#drawn().includes(/** @type {HTMLElement} */ (t)) ? /** @type {HTMLElement} */ (t) : null;
    };
    // A press focuses the tab without the browser's scroll (the click then selects it, and the selection shows it), and
    // never focuses a disabled one.
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => {
      const t = tabOf(event);
      if (!t || event.button !== 0) return;
      event.preventDefault();
      if (!this.#off(t)) t.focus({ preventScroll: true });
    });
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      const t = tabOf(event);
      if (!t || this.#off(t)) return;
      this.proposeChange('value', /** @type {any} */ (t).value, { reason: 'item-press', event });
    });
  }
}
