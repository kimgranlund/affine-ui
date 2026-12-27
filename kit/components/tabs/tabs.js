// @ts-check
/**
 * <ui-tabs aria-label="Settings" value="general">
 *   <div data-part="list"><ui-tab value="general">General</ui-tab><ui-tab value="privacy">Privacy</ui-tab></div>
 *   <ui-tab-panel value="general">…</ui-tab-panel><ui-tab-panel value="privacy">…</ui-tab-panel>
 * </ui-tabs>
 * A sibling of the disclosure views (docs/loops/parity/plan.md, F3): the APG Tabs pattern, with automatic or manual activation. The tabs
 * element holds the value and provides the selected tab and the shown panel (TabsContext); each ui-tab and ui-tab-panel
 * consumes them. Neither imports the other's class.
 *
 * Parts, all the author's: a [data-part=list] child, which gets role="tablist" (unless it has a role) and the element's name,
 * holding the ui-tab elements; then the ui-tab-panel elements, direct children. A panel belongs to the tab with its `value`.
 * Tabs and panels of a ui-tabs nested in a panel are never this one's. The list may arrive after connect or be replaced: it takes
 * the role and the name then, and a replaced one gives them back. A tab's and a panel's `value` and `disabled` are read from their
 * attributes, which a property write reflects, so a member the page has not defined yet counts and its upgrade changes nothing.
 * A tab is drawn when neither it nor anything between it and the list is `hidden`. Only drawn tabs are focused, selected or
 * reached by a key; a disabled tab (or every tab, while the element is disabled) is skipped and never selected.
 *
 * The selected tab: the drawn, enabled tab whose value is `value`, else the first drawn, enabled tab, else none. The `value`
 * property reads the selected tab's value (what was written when there is no such tab); a write is kept, so a tab that later
 * matches is selected. The panel of the selected tab is shown; every other panel of this element is `hidden`. A tab removed,
 * hidden or disabled, or a tab added, moves the selection by the same rule. When the selected tab is removed, hidden, disabled or
 * given another value and another is selected, the element fires input then change (as a pick does; no beforechange, since the
 * tab is gone), and where the written value named that tab it now names the new one. A tab added, a value that names no tab
 * (it waits) and its tab arriving later move the selection silently.
 * Focus is roving() (../../core/roving.js) in focus mode: one tab stop, the selected tab; Left and Right (swapped under
 * `direction: rtl`) move to the previous and next enabled drawn tab, wrapping; Home and End to the first and last. A move
 * selects the tab it lands on (automatic activation); a refused move leaves focus on that tab and the selection, its panel and
 * the tab stop where they were. Tab from the selected tab goes to its panel (ui-tab-panel is a tab stop).
 * `orientation="vertical"`: the list is a column before the panel (tabs.css), Up and Down move in place of Left and Right, and the list gets
 * aria-orientation="vertical" unless the author wrote one.
 * `activation="manual"`: a move only moves the focus, and proposes nothing; Enter, Space or a click selects the tab. While focus is on a tab that tab
 * is the tab stop, so Tab goes on to the panel and not to the selected tab again; once focus has left, the stop is the selected tab, where Tab comes back in.
 * Every way the selected tab changes scrolls it into view inside the list, by the least that shows it and the list's scroll padding (room for the
 * focus ring, tabs.css); this never scrolls the
 * page (a key move's focus() is the browser's own, which may).
 * A pointer press on a tab focuses it without scrolling, and the click selects it.
 * The value changes only through the change path (UIElement.proposeChange, ../../core/element.js), key `value`:
 *   an arrow key, Home or End      (activation automatic) beforechange with reason `list-navigation` and the key's event, then input and change;
 *   a click on a tab, or Enter or Space on one (ui-tab mounts `press`)   reason `item-press` and the event;
 *   select(value), setValue(value or label)   the actions a script or an agent calls: reason `imperative`, no event.
 * An action returns true if the value changed, false if disabled, unmatched, unchanged or refused. A property write fires nothing;
 * a selection that moves because its tab went fires input and change (above).
 * While disabled it has no tab stop among its tabs and nothing moves or selects; every tab reads as disabled.
 */
import { UIElement } from '../../core/element.js';
import { createContext } from '../../core/context.js';
import { signal, untracked } from '../../core/signals.js';
import { roving, drawnIn } from '../../core/roving.js';
import { reveal } from '../../core/fit.js';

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

/** A tab's or panel's value, read from the attribute: a member the page has not defined yet has no property, and a property write reflects. @param {Element} el */
const valueOf = (el) => el.getAttribute('value') ?? '';

/** Whether a tab carries `disabled`, from the attribute, for the same reason. @param {Element} el */
const disabledOf = (el) => el.hasAttribute('disabled');

/** A tab's label: its text. @param {Element} tab */
const labelOf = (tab) => (tab.textContent ?? '').trim();

export class UITabs extends UIElement {
  static props = { value: String, disabled: Boolean, activation: { type: String, values: ['automatic', 'manual'], default: 'automatic' },
    orientation: { type: String, values: ['horizontal', 'vertical'], default: 'horizontal' } };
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

  /** The tabs a person can reach: neither the tab nor anything between it and the element is hidden or display: none, and the tab is not visibility: hidden. @returns {HTMLElement[]} */
  #drawn() {
    return this.#all().filter((t) => drawnIn(this, t));
  }

  /** @param {any} tab */
  #off(tab) { return disabledOf(tab) || !!this.disabled; }

  /** The panels of this element, direct children. @returns {HTMLElement[]} */
  #panels() { this.#tick.value; return /** @type {HTMLElement[]} */ ([...this.querySelectorAll(':scope > ui-tab-panel')]); }

  /** The selected tab, by the rule in the header. Reads signals, so an effect or computed that calls it follows it. @returns {HTMLElement | null} */
  #selected() {
    const raw = this.prop('value').value;
    const on = this.#drawn().filter((t) => !disabledOf(t));
    return on.find((t) => valueOf(t) === raw) ?? on[0] ?? null;
  }

  /** The selected tab's value, or what was written when no tab is selected. */
  get value() { const s = this.#selected(); return s ? valueOf(s) : this.prop('value').value; }
  set value(value) { this._write('value', value); }

  /** The tabs, for an agent: [{ value, label, disabled }], drawn ones only. */
  items() {
    return this.#drawn().map((t) => ({ value: valueOf(t), label: labelOf(t), ...(disabledOf(t) ? { disabled: true } : {}) }));
  }

  /** An action: selects the drawn, enabled tab with this value, reason `imperative`. @param {string} value @returns {boolean} True if the value changed. */
  select(value) {
    if (this.disabled || !this.#drawn().some((t) => valueOf(t) === String(value) && !this.#off(t))) return false;
    return this.proposeChange('value', String(value), { reason: 'imperative' });
  }

  /** An action: selects the drawn, enabled tab whose value, or else whose label, is this. @param {string} valueOrLabel @returns {boolean} True if the value changed. */
  setValue(valueOrLabel) {
    const text = String(valueOrLabel), on = this.#drawn().filter((t) => !this.#off(t));
    const hit = on.find((t) => valueOf(t) === text) ?? on.find((t) => labelOf(t) === text);
    return hit ? this.select(valueOf(hit)) : false;
  }

  connected() {

    // The list is the tablist, named as the element is: aria-labelledby or aria-label copied, unless the author named the list.
    // The list may arrive after connect, or be replaced: the observer below runs `claim` at each change, which takes a list
    // that has none of ours and gives back what it wrote on the one it had.
    /** @type {{ list: HTMLElement, role: boolean, name: boolean, way: boolean } | null} */
    let mine = null;
    const copy = () => {
      if (!mine?.name) return;
      attr(mine.list, 'aria-labelledby', this.getAttribute('aria-labelledby'));
      attr(mine.list, 'aria-label', this.getAttribute('aria-labelledby') ? null : this.getAttribute('aria-label'));
    };
    const orient = () => { if (mine?.way) attr(mine.list, 'aria-orientation', this.orientation === 'vertical' ? 'vertical' : null); };
    const release = () => {
      if (!mine) return;
      if (mine.way) mine.list.removeAttribute('aria-orientation');
      if (mine.role) mine.list.removeAttribute('role');
      if (mine.name) { mine.list.removeAttribute('aria-label'); mine.list.removeAttribute('aria-labelledby'); }
      mine = null;
    };
    const claim = () => {
      const list = this.list;
      if (mine && mine.list === list) return;
      release();
      if (!list) return;
      const role = !list.hasAttribute('role');
      if (role) list.setAttribute('role', 'tablist');
      mine = { list, role, name: !list.hasAttribute('aria-label') && !list.hasAttribute('aria-labelledby'), way: !list.hasAttribute('aria-orientation') };
      copy();
      untracked(orient);
    };

    this.observe(this, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'value', 'disabled', 'data-part'] }, claim, { count: this.#tick });
    this.observe(this, { attributes: true, attributeFilter: ['aria-label', 'aria-labelledby'] }, copy);
    claim();
    this.use(() => release);
    this.effect(() => { this.orientation; untracked(orient); });
    const selected = this.computed(() => this.#selected());
    const shown = this.computed(() => {
      const s = selected.value;
      return s ? this.#panels().find((p) => valueOf(p) === valueOf(s)) ?? null : null;
    });
    this.provide(TabsContext, { selected, shown, disabled: this.computed(() => !!this.disabled) });
    this.effect(() => { this.state('disabled', !!this.disabled); });

    // Each tab controls its panel, and each panel is labelled by its tab: ids are made where there are none.
    this.effect(() => {
      const panels = this.#panels();
      for (const t of this.#all()) {
        const p = panels.find((x) => valueOf(x) === valueOf(t)) ?? null;
        if (p && !t.id) t.id = `ui-tab-${++made}`;
        if (p && !p.id) p.id = `ui-tab-panel-${++made}`;
        attr(t, 'aria-controls', p ? p.id : null);
      }
      for (const p of panels) {
        const t = this.#all().find((x) => valueOf(x) === valueOf(p)) ?? null;
        if (t && !t.id) t.id = `ui-tab-${++made}`;
        attr(p, 'aria-labelledby', t ? t.id : null);
      }
    });

    // The selection moved by itself: the selected tab was removed, hidden, disabled or given another value, and another is selected.
    // It is announced as a pick is, input then change, with no beforechange (the tab is gone, so it cannot be refused). Where the
    // written value named the tab that went, the new tab's value is written, so the old tab coming back does not take the selection
    // again; a written value that named no tab keeps waiting. A tab added, a property write and a key or click move it otherwise.
    /** @type {{ tab: HTMLElement, value: string } | null} */
    let was = null;
    this.effect(() => {
      const s = selected.value, raw = this.prop('value').value;
      const before = was;
      was = s ? { tab: s, value: valueOf(s) } : null;
      if (!before || !s || s === before.tab) return;
      const on = this.#drawn().filter((t) => !disabledOf(t));
      const gone = !on.includes(before.tab) || valueOf(before.tab) !== before.value;
      if (!gone || valueOf(s) === before.value) return;
      untracked(() => {
        if (raw === before.value) this._write('value', valueOf(s));
        this.announce('commit');
      });
    });

    // Every way the selected tab changes shows it inside the list.
    this.effect(() => { const s = selected.value; const list = this.list, axis = this.orientation === 'vertical' ? 'y' : 'x'; if (s && list) reveal(s, { box: list, axis, clear: 'scroll-padding' }); });

    // Manual activation: the tab that holds focus, while one does.
    const held = signal(/** @type {HTMLElement | null} */ (null));
    this.listen(this, 'focusin', (/** @type {FocusEvent} */ event) => { const t = /** @type {HTMLElement} */ (event.target); held.value = this.#all().includes(t) ? t : null; });
    this.listen(this, 'focusout', () => { held.value = null; });
    const stop = () => { const t = this.activation === 'manual' ? held.value : null; return t && this.#drawn().includes(t) && !this.#off(t) ? t : selected.value; };

    // The arrows follow `orientation`, which roving reads once: a change mounts it again.
    this.effect(() => {
      const { orientation } = this;
      return untracked(() => roving(this, {
        items: () => this.#drawn(),
        orientation, wrap: true, page: 0,
        disabled: (/** @type {HTMLElement} */ t) => this.#off(t),
        active: { get: stop },
        onMove: (/** @type {HTMLElement} */ t, /** @type {KeyboardEvent} */ event) => {
          if (this.activation === 'automatic') this.proposeChange('value', valueOf(t), { reason: 'list-navigation', event });
        },
      }));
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
      this.proposeChange('value', valueOf(t), { reason: 'item-press', event });
    });
  }
}
