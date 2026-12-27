// @ts-check
/**
 * <ui-treegrid aria-label="Files" expanded="src">
 *   <table class="index"><thead><tr><th>Name</th><th>Size</th></tr></thead><tbody>
 *     <tr data-value="src"><td>src</td><td>2</td></tr>
 *     <tr aria-level="2"><td>grid.js</td><td>9</td></tr>
 *     <tr><td>README</td><td>1</td></tr>
 *   </tbody></table>
 * </ui-treegrid>
 * The APG treegrid, rows first, with cell focus too: ui-grid (../grid/grid.js) with rows in levels that open and close, and each
 * body row itself focusable. Everything ui-grid says holds (roles, the name, one tab stop, the cell keys, controls in cells,
 * reveal, focus kept when its cell's row goes), with role "treegrid" on the table.
 *
 * Levels. The body rows (not a thead's or a tfoot's) are the tree, in document order. A row's level is its aria-level, which
 * the author writes (none is level 1; the element writes aria-level="1" there). A row is a parent when the next row the
 * author has not hidden is deeper. A row's key is its data-value, else its first cell's text, white space as "-"; a parent
 * whose key is empty never opens, and two parents with one key open and close together (give each a distinct data-value).
 * `expanded`, a change key: the keys of the open parents, space-separated, in row order. A row under a closed parent is
 * folded: the element marks it data-folded, which the stylesheet draws as display: none, and it is never focused. Whenever
 * rows are added, removed or hidden, or expanded changes, the element writes on every body row the author has not hidden:
 * aria-level, data-level (the level, at most 8: the stylesheet indents by it, so a row deeper than 8 keeps level 8's indent), aria-setsize and aria-posinset (among the rows of the same parent, folded ones counted), and aria-expanded,
 * "true" or "false", on a parent only (an author's aria-expanded is overwritten).
 * Rows. Each drawn body row leads its cells in gridNav (../../core/roving.js): it takes focus (a roving tabindex, -1 until it is the
 * one last focused, then the tab stop) and draws the ring on its own edge. Keys on a row:
 *   Right (Left under rtl)   a closed parent opens; on an open parent or a leaf, focus moves to the row's first cell.
 *   Left (Right under rtl)   an open parent closes; any other row moves to its parent row; at level 1, nothing.
 *   Enter                    a parent opens or closes, once while the key is held; on a leaf, nothing.
 *   Down, Up                 the next and previous shown body row.  Home, End (with Ctrl too)  the first and last body row.
 *   Page Down, Page Up       ten shown body rows down and up, clamped.
 * Keys on the first drawn cell of a body row, beside ui-grid's:
 *   Right (Left under rtl)   a closed parent opens. Otherwise it is ui-grid's: the next cell (also on a parent with an empty key).
 *   Left (Right under rtl)   to the row. The direction is the row's (which inherits the table's): a dir on a table or row counts, one on the cell alone does not.
 * A pointer's click in the first cell's caret box (its ::before, at the start of its content) opens or closes a parent.
 * Each change of `expanded` goes through the change path (UIElement.proposeChange, ../../core/element.js): Right, Left, Enter
 * and a click on the caret with reason `press` and the event; expand(row), collapse(row) and toggle(row), the actions, with
 * reason `imperative`; each takes a key or a row element. A property write fires nothing. When a parent closes by any of
 * these, a property write too, while focus is on a row under it or in one of its cells, focus moves to the parent row (the
 * nearest row above that is still shown).
 */
import { UIGrid, attr, drawn } from '../grid/grid.js';
import { lengths } from '../../core/fit.js';

/** A row's level: its aria-level, at least 1. @param {Element} row */
const levelOf = (row) => Math.max(1, parseInt(row.getAttribute('aria-level') ?? '', 10) || 1);
/** A row's key: its data-value, else its first cell's text, each run of white space as one "-" (`expanded` is split on white space). @param {HTMLTableRowElement} row */
export const keyOf = (row) => (row.dataset.value ?? row.cells[0]?.textContent ?? '').trim().replace(/\s+/g, '-');

export class UITreegrid extends UIGrid {
  static props = { expanded: String };
  /** What an agent sees and may do (AgentDescriptor, ../../core/element.js). */
  static agent = Object.freeze({ component: 'treegrid', key: 'expanded', actions: Object.freeze(['expand', 'collapse', 'toggle']), items: 'items' });

  get gridRole() { return 'treegrid'; }

  /** The body rows the author has not hidden, in order. @returns {HTMLTableRowElement[]} */
  #body() { return this.allRows().filter((r) => r.parentElement?.localName === 'tbody' && !r.hidden); }

  /** The tree of the body rows: each row's parent row and whether it is a parent. */
  #tree() {
    const rows = this.#body();
    /** @type {Map<HTMLTableRowElement, { level: number, up: HTMLTableRowElement | null, parent: boolean }>} */
    const info = new Map();
    /** @type {HTMLTableRowElement[]} */
    const stack = [];
    rows.forEach((r, i) => {
      const level = levelOf(r);
      while (stack.length && levelOf(stack[stack.length - 1]) >= level) stack.pop();
      info.set(r, { level, up: stack[stack.length - 1] ?? null, parent: i + 1 < rows.length && levelOf(rows[i + 1]) > level });
      stack.push(r);
    });
    return { rows, info };
  }

  /** The open keys. @returns {Set<string>} */
  #open() { return new Set(String(/** @type {any} */ (this).expanded ?? '').split(/\s+/).filter(Boolean)); }

  /** Folded: some row above it is a closed parent. @param {{ info: Map<HTMLTableRowElement, { up: HTMLTableRowElement | null }> }} t @param {HTMLTableRowElement} row */
  #folded(t, row, open = this.#open()) {
    for (let up = t.info.get(row)?.up; up; up = t.info.get(up)?.up ?? null) if (!open.has(keyOf(up))) return true;
    return false;
  }

  shownRows() {
    const t = this.#tree(), open = this.#open();
    return super.shownRows().filter((r) => !t.info.has(r) || !this.#folded(t, r, open));
  }

  /** The drawn cells, row by row, each body row led by the row itself, which takes focus as a cell does (gridNav's lead). @returns {HTMLElement[][]} */
  cells() {
    return this.shownRows().map((r) => {
      const cells = /** @type {HTMLElement[]} */ ([...r.cells]).filter(drawn);
      return cells.length && r.parentElement?.localName === 'tbody' ? [r, ...cells] : cells;
    }).filter((r) => r.length);
  }

  /** The body row an element is, or the row of the cell it is in, or null. @param {EventTarget | null} el @returns {HTMLTableRowElement | null} */
  #rowOf(el) {
    if (!(el instanceof Element)) return null;
    const t = this.table();
    const row = el.localName === 'tr' ? el : this.cellOf(el)?.parentElement ?? null;
    return row && row.localName === 'tr' && row.parentElement?.localName === 'tbody' && row.closest('table') === t ? /** @type {HTMLTableRowElement} */ (row) : null;
  }

  /** The parents, for an agent: [{ value, label }], value the key, label the first cell's text. */
  items() {
    const t = this.#tree();
    return t.rows.filter((r) => t.info.get(r)?.parent).map((r) => ({ value: keyOf(r), label: (r.cells[0]?.textContent ?? '').trim() }));
  }

  /** The parent row a key or row names. @param {string | HTMLTableRowElement} which */
  #row(which) {
    const t = this.#tree();
    const parent = (/** @type {HTMLTableRowElement} */ x) => t.info.get(x)?.parent;
    const r = typeof which === 'string' ? t.rows.find((x) => parent(x) && keyOf(x) === which) ?? t.rows.find((x) => parent(x) && (x.cells[0]?.textContent ?? '').trim() === which) : which;
    return r && t.info.get(r)?.parent ? r : null;
  }

  /** Proposes a parent open or closed; true if `expanded` changed. @param {HTMLTableRowElement} row @param {boolean} open @param {import('../../core/change.js').ChangeReason} reason @param {Event} [event] */
  #set(row, open, reason, event) {
    const t = this.#tree(), keys = this.#open(), k = keyOf(row);
    if (!k) return false;
    if (open) keys.add(k); else keys.delete(k);
    const next = t.rows.filter((r) => t.info.get(r)?.parent && keys.has(keyOf(r))).map(keyOf);
    const rest = [...keys].filter((x) => !next.includes(x));
    const value = [...next, ...rest].join(' ');
    if (this.#open().has(k) === open) return false;
    return this.proposeChange('expanded', value, { reason, event });
  }

  /** @param {HTMLTableRowElement} row */
  #firstCell(row) { return /** @type {HTMLElement | undefined} */ ([...row.cells].find(drawn)); }

  /** An action: opens a parent, by key, first-cell text or element. @param {string | HTMLTableRowElement} row @returns {boolean} True if it changed. */
  expand(row) { const r = this.#row(row); return r ? this.#set(r, true, 'imperative') : false; }
  /** An action: closes a parent. @param {string | HTMLTableRowElement} row @returns {boolean} */
  collapse(row) { const r = this.#row(row); return r ? this.#set(r, false, 'imperative') : false; }
  /** An action: opens a closed parent, closes an open one. @param {string | HTMLTableRowElement} row @returns {boolean} */
  toggle(row) { const r = this.#row(row); return r ? this.#set(r, !this.#open().has(keyOf(r)), 'imperative') : false; }

  /** The caret box of a parent's first cell, as the screen has it: its ::before, at the start of the content, by the cell's own direction (the one its
   * content, the caret with it, is laid out in). The lengths are computed, in the cell's CSS pixels, so they are scaled to the screen's by the ratio of its rect
   * to its border box: under an ancestor zoom or transform a rect and a computed length differ. @param {HTMLElement} cell */
  #caret(cell) {
    const s = getComputedStyle(cell), r = cell.getBoundingClientRect(), box = lengths(cell), k = box?.width ? r.width / box.width : 1;
    const before = getComputedStyle(cell, '::before'), w = k * (parseFloat(before.width) + parseFloat(before.marginInlineStart) + parseFloat(before.marginInlineEnd));
    const rtl = s.direction === 'rtl', pad = k * parseFloat(rtl ? s.paddingRight : s.paddingLeft), border = k * parseFloat(rtl ? s.borderRightWidth : s.borderLeftWidth);
    return rtl ? { left: r.right - border - pad - w, right: r.right } : { left: r.left, right: r.left + border + pad + w };
  }

  connected() {
    const self = /** @type {any} */ (this);
    // Before ui-grid's listeners and gridNav. On a row: Right opens a closed parent, Left closes an open one or climbs to the parent
    // row, Enter opens or closes a parent; every other key, and Right on an open parent or a leaf, is gridNav's (the row's lead).
    // On a row's first cell: Right opens a closed parent, as before; Left is gridNav's, back to the row.
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const row = this.#rowOf(event.target);
      if (!row) return;
      const t = this.#tree(), info = t.info.get(row);
      if (!info) return;
      const onRow = event.target === row;
      if (!onRow && (this.cellOf(event.target) !== event.target || this.#firstCell(row) !== event.target)) return;
      const rtl = getComputedStyle(row).direction === 'rtl', k = event.key;
      const opening = k === (rtl ? 'ArrowLeft' : 'ArrowRight'), closing = k === (rtl ? 'ArrowRight' : 'ArrowLeft');
      const key = keyOf(row), open = this.#open().has(key), can = info.parent && key !== '';
      if (opening && can && !open) { event.preventDefault(); this.#set(row, true, 'press', event); }
      else if (onRow && k === 'Enter' && can) { event.preventDefault(); if (!event.repeat) this.#set(row, !open, 'press', event); }
      else if (onRow && closing && can && open) { event.preventDefault(); this.#set(row, false, 'press', event); }
      else if (onRow && closing) { event.preventDefault(); if (info.up) info.up.focus(); }
    });
    this.listen(this, 'click', (/** @type {MouseEvent} */ event) => {
      if (event.detail === 0) return;
      const cell = this.cellOf(event.target);
      if (!cell) return;
      const row = /** @type {HTMLTableRowElement} */ (cell.parentElement), t = this.#tree();
      if (!t.info.get(row)?.parent || this.#firstCell(row) !== cell) return;
      const c = this.#caret(cell);
      if (event.clientX >= c.left && event.clientX < c.right) this.#set(row, !this.#open().has(keyOf(row)), 'press', event);
    });

    super.connected();

    // The structure: each body row's level, set size, position and expanded state, and data-folded under a closed parent.
    this.effect(() => {
      self.expanded;
      const t = this.#tree(), open = this.#open();
      /** @type {Map<HTMLTableRowElement | null, HTMLTableRowElement[]>} */
      const siblings = new Map();
      for (const r of t.rows) { const up = t.info.get(r)?.up ?? null; siblings.set(up, [...(siblings.get(up) ?? []), r]); }
      for (const r of t.rows) {
        const info = /** @type {{ level: number, up: HTMLTableRowElement | null, parent: boolean }} */ (t.info.get(r));
        const set = /** @type {HTMLTableRowElement[]} */ (siblings.get(info.up));
        if (!r.hasAttribute('aria-level')) r.setAttribute('aria-level', '1');
        attr(r, 'data-level', String(Math.min(info.level, 8)));
        attr(r, 'aria-setsize', String(set.length));
        attr(r, 'aria-posinset', String(set.indexOf(r) + 1));
        attr(r, 'aria-expanded', info.parent ? String(open.has(keyOf(r))) : null);
        attr(r, 'data-folded', this.#folded(t, r, open) ? '' : null);
      }
    });

    // Focus under a parent that closed, by any path (a key, a click, an action, a property write): it moves to the nearest row above
    // it that is still shown, the parent row, before the browser drops it from the folded row.
    this.effect(() => {
      self.expanded;
      const a = document.activeElement, row = this.#rowOf(a);
      if (!row) return;
      const t = this.#tree(), open = this.#open();
      if (!t.info.has(row) || !this.#folded(t, row, open)) return;
      let up = t.info.get(row)?.up ?? null;
      while (up && this.#folded(t, up, open)) up = t.info.get(up)?.up ?? null;
      up?.focus();
    });
  }
}
