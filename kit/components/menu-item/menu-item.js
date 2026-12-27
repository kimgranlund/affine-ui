// @ts-check
/**
 * <ui-menu-item value="copy">Copy</ui-menu-item>, inside a <ui-menu> (or a div role=group in one).
 * <ui-menu-item type="checkbox" checked>Show grid</ui-menu-item>, <ui-menu-item type="radio" value="s">Small</ui-menu-item>
 * <ui-menu-item>Share<ui-menu><ui-menu-item>Email</ui-menu-item></ui-menu></ui-menu-item>   an item that holds a submenu
 *
 * `indeterminate`, on a checkbox item alone: some of what it stands for is on (Bold over a partly bold selection). As ui-checkbox's: a dash in place of the
 * tick and aria-checked="mixed" whatever `checked` is, :state(indeterminate); a press or an action that changes `checked` ends it, and setChecked to the
 * value `checked` has ends it alone, firing nothing. A refusal leaves both. A plain or a radio item ignores it.
 *
 * `type` gives the role: item → menuitem, checkbox → menuitemcheckbox, radio → menuitemradio (with aria-checked through the
 * internals). It creates a mark part at the start (a tick for a checked checkbox, a dot drawn in CSS for a checked radio, hidden on a plain
 * item) and, while it holds a ui-menu child, a chevron part at the end, pointing to the end (left under rtl), or, while its submenu is open on its start side
 * (moved there by the room), to that side: read at each open of the submenu and again while it is open. Its menu owns the keys, the focus and the closing; the item
 * owns its value:
 *   a click (a real one, or the one its menu makes from Enter or Space) on an enabled item that holds no submenu: a checkbox item
 *   proposes `checked` flipped, a radio item that is not checked proposes `checked` true (UIElement.proposeChange, ../../core/element.js,
 *   reason `item-press`, the click as its event); an allowed radio write unchecks the other radio items with the same parent element by a
 *   property write, which fires nothing. A refusal leaves every item as it was. A plain item changes nothing: a page listens for its click.
 *   setChecked(checked)   an action: reason `imperative`, no event; false for a plain item, a radio item asked to uncheck, a disabled
 *                         item, no change or a refusal.
 *   press()               an action: clicks the item as a person does (so its menu closes as it does after a click); false for a disabled
 *                         item, and for a checkbox or radio item whose click changed nothing or was refused.
 * A disabled item is silent, as a disabled ui-button is: its click (a pointer's, a key's through its menu, a script's click()) reaches
 * no listener of the page and not its menu, so the menu stays open.
 * A property write and a form reset fire nothing (it is not a form control).
 * `:state(active)` while it holds focus (its menu moves focus by the arrow keys, typeahead and the pointer), `:state(checked)` on a
 * checked checkbox or radio item, `:state(indeterminate)` on a mixed checkbox item, `:state(expanded)` while its submenu is open, `:state(disabled)`, `:state(icon-start)` while it holds a ui-icon
 * and `:state(submenu)` while it holds a submenu (its ends' cells, D85).
 * Its name is its text. An item that holds a submenu is named by its own text without the submenu's (internals.ariaLabel), unless the
 * author wrote aria-label or aria-labelledby.
 */
import { UIElement } from '../../core/element.js';
import { followRoom } from '../../core/popup.js';
import { CHECK, MINUS, CARET_RIGHT } from '../icon/marks.js';

/** The caret mirrored on its 256 grid: the chevron of an item whose open submenu the room moved to its start side. */
const MIRROR = 'matrix(-1 0 0 1 256 0)';
const ROLES = { item: 'menuitem', checkbox: 'menuitemcheckbox', radio: 'menuitemradio' };

export class UIMenuItem extends UIElement {
  static role = 'menuitem';
  static props = {
    type: { type: String, values: ['item', 'checkbox', 'radio'], default: 'item' },
    checked: Boolean,
    indeterminate: Boolean,
    value: String,
    disabled: Boolean,
  };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). */
  static agent = Object.freeze({ component: 'menu-item', key: 'checked', state: Object.freeze(['type', 'indeterminate', 'disabled']), actions: Object.freeze(['setChecked', 'press']) });
  static parts = {
    mark: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { 'aria-hidden': 'true' } },
    chevron: { tag: 'span', at: /** @type {const} */ ('end'), attrs: { 'aria-hidden': 'true' } },
  };

  /** The ui-menu this item holds, if any. @returns {HTMLElement | null} */
  get submenu() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > ui-menu')); }
  /** Whether it is a checkbox or a radio item. */
  get checkable() { const t = this.type; return t === 'checkbox' || t === 'radio'; }

  /** Whether it is mixed: a checkbox item that is indeterminate. */
  get #mixed() { return this.type === 'checkbox' && this.indeterminate; }

  /** Its own text: the text of everything but the parts and the submenu. */
  get label() {
    let t = '';
    const walk = (/** @type {Node} */ n) => { for (const c of n.childNodes) { if (c.nodeType === 3) t += c.textContent; else if (c instanceof Element && !c.hasAttribute('data-part') && c.localName !== 'ui-menu' && c.getAttribute('aria-hidden') !== 'true') walk(c); } };
    walk(this);
    return t.replace(/\s+/g, ' ').trim();
  }

  /** @param {boolean} next @param {{ reason: 'item-press' | 'imperative', event?: Event }} how */
  #propose(next, how) {
    if (this.disabled || !this.checkable || this.submenu) return false;
    if (this.type === 'radio' && !next) return false;
    return this.proposeChange('checked', next, { ...how, write: (value) => {
      if (this.type === 'radio' && value) for (const sib of this.parentElement?.children ?? []) if (sib !== this && sib.localName === 'ui-menu-item' && /** @type {any} */ (sib).type === 'radio') /** @type {any} */ (sib).checked = false;
      this.checked = value;
      if (this.#mixed) this.indeterminate = false; // in the same step, so a listener reads both as they now are
    } });
  }

  /** An action: checks or unchecks a checkbox item, checks a radio item. @param {boolean} checked @returns {boolean} True if it changed. */
  setChecked(checked) {
    if (this.#mixed && !this.disabled && !this.submenu && this.checked === !!checked) { this.indeterminate = false; return true; }
    return this.#propose(!!checked, { reason: 'imperative' });
  }

  /** What the last click of an enabled item came to: false when a checkbox or radio item's click changed nothing. */
  #pressed = true;

  /** An action: clicks the item. @returns {boolean} False if it is disabled, or its click changed nothing or was refused. */
  press() {
    if (this.disabled) return false;
    this.#pressed = true;
    this.click();
    return this.#pressed;
  }

  connected() {
    const mark = /** @type {HTMLElement} */ (this.ensurePart('mark'));
    if (!mark.firstElementChild) mark.innerHTML = '<svg viewBox="0 0 256 256"><path></path></svg>';
    this.effect(() => {
      const type = this.type, checkable = type !== 'item';
      this.internals.role = ROLES[/** @type {'item'} */ (type)] ?? 'menuitem';
      this.internals.ariaChecked = this.#mixed ? 'mixed' : checkable ? String(!!this.checked) : null;
      this.internals.ariaDisabled = this.disabled ? 'true' : null;
      this.state('checked', checkable && this.checked);
      this.state('indeterminate', this.#mixed);
      this.state('disabled', this.disabled);
      // The tick, or the dash while mixed; a radio item draws its dot in CSS (menu-item.css), sized by --menu-item-dot-size, as ui-radio does.
      const path = mark.querySelector('path'), glyph = this.#mixed ? MINUS : CHECK;
      if (path && path.getAttribute('d') !== glyph) path.setAttribute('d', glyph);
    });
    // The chevron and the name follow a submenu added or removed, and the item's own text.
    const follow = () => {
      const menu = this.submenu;
      const chevron = this.querySelector(':scope > [data-part="chevron"]');
      if (menu && !chevron) { const c = /** @type {HTMLElement} */ (this.ensurePart('chevron')); c.innerHTML = `<svg viewBox="0 0 256 256"><path d="${CARET_RIGHT}"></path></svg>`; }
      else if (!menu && chevron?.hasAttribute('data-created')) chevron.remove();
      // Which ends hold something (D85): the stylesheet lays out a cell for each.
      this.state('icon-start', !!this.querySelector(':scope > ui-icon'));
      this.state('submenu', !!menu);
      const label = menu && !this.hasAttribute('aria-label') && !this.hasAttribute('aria-labelledby') ? this.label : null;
      if (this.internals.ariaLabel !== label) this.internals.ariaLabel = label;
    };
    follow();
    // Not its own writes: a record inside the mark or the chevron is skipped, or the observer would see itself.
    const inPart = (/** @type {Node} */ n) => { const el = n instanceof Element ? n : n.parentElement; const part = el?.closest('[data-part]'); return !!part && part.parentElement === this; };
    this.observe(this, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['aria-label', 'aria-labelledby'] }, (records) => { if (records.some((r) => !inPart(r.target) && !(r.type === 'childList' && [...r.addedNodes, ...r.removedNodes].every((n) => n instanceof Element && n.hasAttribute('data-part'))))) follow(); });
    // The chevron points where its open submenu is drawn: its own side, the end, unless the room moved the submenu to the start side. Read from the two boxes at each
    // open of the submenu and again while it is open (followRoom: a resize, a scroll); closed, it points to the end again. Only a chevron the item made is turned.
    let unfollow = /** @type {null | (() => void)} */ (null);
    const aim = () => {
      const menu = this.submenu, chevron = this.querySelector(':scope > [data-part="chevron"][data-created]'), path = chevron?.querySelector(':scope > svg > path');
      if (!path) return;
      let start = false;
      if (menu?.matches(':popover-open')) { const s = menu.getBoundingClientRect(), i = this.getBoundingClientRect(); start = this.matches(':dir(rtl)') ? s.left >= i.right - 0.5 : s.right <= i.left + 0.5; }
      if (start !== path.hasAttribute('transform')) { if (start) path.setAttribute('transform', MIRROR); else path.removeAttribute('transform'); }
    };
    // A toggle does not bubble: the capture phase hears its submenu's, and one of a submenu deeper down is not its own.
    this.listen(this, 'toggle', (/** @type {Event} */ event) => {
      const menu = this.submenu;
      if (!menu || event.target !== menu) return;
      unfollow?.(); unfollow = null;
      if (menu.matches(':popover-open')) unfollow = followRoom(menu, this, aim);
      aim();
    }, { capture: true });
    this.use(() => () => { unfollow?.(); unfollow = null; });
    // Active while it holds focus.
    this.listen(this, 'focus', () => this.state('active', true));
    this.listen(this, 'blur', () => this.state('active', false));
    this.state('active', this === document.activeElement);
    // A disabled item is silent: nobody else hears its click, not the page and not its menu (which would close). The capture phase
    // reaches it before a listener of the page on the item. A click that bubbles up from its submenu is not its own.
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      if (this.disabled && event.target instanceof Element && event.target.closest('ui-menu-item, ui-menu') === this) { event.stopImmediatePropagation(); event.preventDefault(); }
    }, { capture: true });
    // Its own click, not one that bubbles up from its submenu.
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      if (!(event.target instanceof Element) || event.target.closest('ui-menu-item, ui-menu') !== this) return;
      if (this.submenu) return;
      if (this.type === 'checkbox') this.#pressed = this.#propose(!this.checked, { reason: 'item-press', event });
      else if (this.type === 'radio') this.#pressed = !this.checked && this.#propose(true, { reason: 'item-press', event });
    });
    // A press on a disabled item keeps focus where it is.
    this.listen(this, 'mousedown', (/** @type {MouseEvent} */ event) => { if (this.disabled && event.target instanceof Element && event.target.closest('ui-menu-item, ui-menu') === this) event.preventDefault(); });
  }
}
