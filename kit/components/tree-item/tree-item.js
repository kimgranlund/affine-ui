// @ts-check
/**
 * <ui-tree-item value="docs">Docs<div data-part="group"><ui-tree-item value="guide">Guide</ui-tree-item></div></ui-tree-item>,
 * inside a <ui-tree> (../tree/tree.js, which handles the keys, the clicks and the structure attributes).
 * It holds `expanded`; selected and active are read from the tree (TreeContext). It is a parent when it has a group part,
 * written by the author: only a parent carries aria-expanded and :state(expanded), and only a parent's group is shown,
 * while it is expanded. The element creates a toggle part (aria-hidden) at its start: a caret on a parent, an empty box of
 * the same size on a leaf, so labels line up.
 * `expanded` changes through the change path (UIElement.proposeChange): the tree's Right, Left and a click on the toggle
 * part, reason `press` and the event; toggle(), expand() and collapse(), the actions, reason `imperative`. An action returns
 * true if it changed the value; false on a leaf, while it or its tree is disabled, unchanged, or refused.
 * A property write fires nothing. Outside a tree it creates its toggle part and reads as a leaf that is neither selected nor active.
 */
import { UIElement } from '../../core/element.js';
import { TreeContext } from '../tree/tree.js';

/** Sets or removes an attribute, only when it differs. @param {Element} el @param {string} name @param {string | null} value */
const attr = (el, name, value) => {
  if (el.getAttribute(name) === value) return;
  if (value === null) el.removeAttribute(name); else el.setAttribute(name, value);
};

export class UITreeItem extends UIElement {
  static role = 'treeitem';
  static props = { value: String, expanded: Boolean, disabled: Boolean };
  static parts = { toggle: { tag: 'span', at: /** @type {const} */ ('start'), attrs: { 'aria-hidden': 'true' } } };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). */
  static agent = Object.freeze({ component: 'tree-item', key: 'expanded', state: Object.freeze(['disabled']), actions: Object.freeze(['toggle', 'expand', 'collapse']) });

  /** @type {{ readonly value: import('../tree/tree.js').Tree | null } | null} */
  #tree = null;

  /** Whether it has child items: an author group part. */
  get isParent() { return !!this.querySelector(':scope > [data-part="group"]'); }

  /** @param {boolean} open @returns {boolean} */
  #set(open) {
    const self = /** @type {any} */ (this);
    if (!this.isParent || self.disabled || this.#tree?.value?.disabled.value) return false;
    return this.proposeChange('expanded', open, { reason: 'imperative' });
  }

  /** An action: opens it if closed, closes it if open. */
  toggle() { return this.#set(!(/** @type {any} */ (this).expanded)); }
  /** An action: opens it. */
  expand() { return this.#set(true); }
  /** An action: closes it. */
  collapse() { return this.#set(false); }

  connected() {
    const self = /** @type {any} */ (this);
    const tree = (this.#tree = this.consume(TreeContext));
    this.ensurePart('toggle');
    const parent = this.computed(() => { tree.value?.tick.value; return this.isParent; });
    this.effect(() => { attr(this, 'aria-expanded', parent.value ? String(!!self.expanded) : null); });
    this.effect(() => { this.state('expanded', parent.value && !!self.expanded); });
    const selected = this.computed(() => !!tree.value && self.value !== '' && tree.value.value.value === self.value);
    this.effect(() => { attr(this, 'aria-selected', tree.value ? String(selected.value) : null); });
    this.effect(() => { this.state('selected', selected.value); });
    this.effect(() => { this.state('active', !!tree.value && tree.value.active.value === this); });
    const off = this.computed(() => !!self.disabled || !!tree.value?.disabled.value);
    this.effect(() => { attr(this, 'aria-disabled', off.value ? 'true' : null); });
    this.effect(() => { this.state('disabled', off.value); });
  }
}
