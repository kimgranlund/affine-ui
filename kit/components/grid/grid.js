// @ts-check
/**
 * <ui-grid aria-label="Builds">
 *   <table class="table"><thead><tr><th>Build</th><th>Branch</th></tr></thead><tbody><tr><td>412</td><td>main</td></tr></tbody></table>
 * </ui-grid>
 * The APG data grid on the author's own <table>, which any table pattern (table.table, table.index) draws: the grid adds no look
 * but the focused cell's ring. It holds no value.
 *
 * Roles. The grid writes role="grid" on its table (the `gridRole` getter; ui-treegrid's is "treegrid"), "row" on each row and
 * "gridcell", "columnheader" (a th in a thead) or "rowheader" (any other th) on each cell, wherever the author wrote no role.
 * The name is the author's aria-label or aria-labelledby on <ui-grid>, the one the validator and an agent read; while the
 * table had neither when the grid first met it, the grid copies both onto it, where the role is.
 *
 * Focus. gridNav() (../../core/roving.js) gives the cells a roving tabindex, one tab stop, over the drawn rows and cells only:
 * a row or cell that is `hidden`, or inside a hidden or undrawn element (checkVisibility, with visibility: hidden and collapse), is never focused. The header row is
 * a row like the others. Keys, on a focused cell:
 *   Right, Left (mirrored under rtl)  the next and previous cell in the row, stopping at its ends.
 *   Down, Up                          the cell in the same column of the next and previous drawn row, clamped to its length.
 *   Home, End                         the row's first and last cell.  Ctrl+Home, Ctrl+End  the first cell of the first row, the last of the last.
 *   Page Down, Page Up                ten drawn rows down and up, clamped.
 *   Enter, F2                         into the cell: focus moves to the first drawn, enabled control inside it.
 *   Escape (from inside a cell)       back to the cell, unless the control used Escape itself (defaultPrevented).
 * Every control inside a cell (FOCUSABLE) has tabindex -1, re-asserted whenever a tabindex in the grid changes, so the grid
 * keeps one tab stop, unless the author wrote its tabindex (a kit control's own, data-tabindex="kit" from tabStop() or "roving" from roving(),
 * is not the author's, so a ui-radio-group or ui-tabs in a cell adds no stop; nor does a ui-grid or ui-treegrid in a cell: its
 * cells are such controls, and a grid takes no notice of a change of its own cells' tabindex, so the outer grid keeps the inner cells at -1 and the inner one does not write them back): Tab from a control leaves the
 * grid, Shift+Tab goes to its cell. A pointer reaches a control directly.
 * Every way a cell takes focus (a key, a click, Escape, focus coming back after its row went) reveals it inside each
 * scrolling box around it, then the page, on both axes, by the least that shows the whole cell; the ring is inside the
 * cell (a negative offset), so a revealed cell's ring is never clipped.
 * When the focused cell, the cell holding the focused control, or a focused row (a subclass's that takes focus, ui-treegrid's) is
 * hidden or removed, focus moves to the cell at the same row and column of what is drawn now (clamped), so it never falls to the
 * page: for a row, the row now at its place (the next drawn one), else the last (the one before); a focused cell or row taken out
 * and put back (a sort appends the rows again) gets the focus back.
 * Rows and cells added, removed or hidden after connect take part at once (a MutationObserver on the grid: children, `hidden`,
 * and `style` and `class` on the table's parts; gridNav's own, for the tab stop, counts those two on the same parts). A hide from a stylesheet rule or a media query changes no attribute, so
 * it is unseen until the next key, focus or change of those: if it hides the row that holds the tab stop, Tab skips the grid till then. Colspan and
 * rowspan are not modelled: a spanned cell is one cell of its own row. A nested table is not a grid of its own.
 */
import { UIElement } from '../../core/element.js';
import { signal } from '../../core/signals.js';
import { gridNav } from '../../core/roving.js';

/** What counts as a control inside a cell. */
export const FOCUSABLE = 'a[href], button, input, select, textarea, summary, iframe, [tabindex], [contenteditable]:not([contenteditable="false"])';

/** Sets or removes an attribute, only when it differs. @param {Element} el @param {string} name @param {string | null} value */
export const attr = (el, name, value) => {
  if (el.getAttribute(name) === value) return;
  if (value === null) el.removeAttribute(name); else el.setAttribute(name, value);
};

/** Drawn: neither it nor anything above it is hidden, display: none, visibility: hidden or visibility: collapse. @param {Element} el */
export const drawn = (el) => el.isConnected && el.checkVisibility({ visibilityProperty: true });

/** The elements whose style or class may hide a row or a cell: the table's own parts, and the grid. gridNav's observer counts a style or class change on these only. */
const PARTS = new Set(['table', 'caption', 'colgroup', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'ui-grid', 'ui-treegrid']);

/**
 * Scrolls each scrolling box around an element, and then the page, by the least that puts the whole element inside, on
 * both axes. A scroll offset may be whole pixels (WebKit), so a step is rounded away from zero: the whole cell shows. @param {Element} el
 */
export const reveal = (el) => {
  const scrolls = (/** @type {string} */ o) => o === 'auto' || o === 'scroll';
  for (let box = el.parentElement; box; box = box.parentElement) {
    if (box === document.documentElement || box === document.body) continue;
    const s = getComputedStyle(box);
    const y = scrolls(s.overflowY) && box.scrollHeight > box.clientHeight, x = scrolls(s.overflowX) && box.scrollWidth > box.clientWidth;
    if (!x && !y) continue;
    const b = box.getBoundingClientRect(), r = el.getBoundingClientRect();
    if (y) {
      const top = b.top + box.clientTop, bottom = top + box.clientHeight;
      if (r.top < top) box.scrollTop += Math.floor(r.top - top); else if (r.bottom > bottom) box.scrollTop += Math.ceil(r.bottom - bottom);
    }
    if (x) {
      const left = b.left + box.clientLeft, right = left + box.clientWidth;
      if (r.left < left) box.scrollLeft += Math.floor(r.left - left); else if (r.right > right) box.scrollLeft += Math.ceil(r.right - right);
    }
  }
  const r = el.getBoundingClientRect(), w = document.documentElement.clientWidth, h = document.documentElement.clientHeight;
  const dy = r.top < 0 ? r.top : r.bottom > h ? r.bottom - h : 0, dx = r.left < 0 ? r.left : r.right > w ? r.right - w : 0;
  if (dx || dy) window.scrollBy(dx, dy);
};

export class UIGrid extends UIElement {
  static props = {};

  /** Bumped by the grid's MutationObserver: rows and cells added, removed or hidden, a tabindex or a name changed. */
  tick = signal(0);
  /** The cell focus was last on or in (or a row that took focus itself), the control inside it that held focus (if any), and where the cell was among the drawn cells. @type {{ cell: HTMLElement, ctl: HTMLElement | null, r: number, c: number } | null} */
  #was = null;
  /** Tables the grid names from its own attributes (they had no name of their own when it met them). */
  #named = new WeakSet();
  /** Controls inside cells the grid has met, and those whose tabindex it keeps at -1 (all but an author's own tabindex). */
  #kept = new WeakSet();
  #managed = new WeakSet();
  /** Tables the grid has met. */
  #met = new WeakSet();
  /** The grid's observer, so a pending record can be taken at once (#drain). @type {MutationObserver | null} */
  #observer = null;
  /** A row or cell holding focus was taken out of the document since focus last entered a cell: if it is back and focus is on the page, the grid puts it back. */
  #removed = false;

  /** The role written on the table. */
  get gridRole() { return 'grid'; }

  /** The author's table: the grid's one table child. @returns {HTMLTableElement | null} */
  table() { return /** @type {HTMLTableElement | null} */ (this.querySelector(':scope > table')); }

  /** Every row of the table, in order, drawn or not. @returns {HTMLTableRowElement[]} */
  allRows() { this.tick.value; const t = this.table(); return t ? [...t.rows] : []; }

  /** The rows to reach: every row here (cells() keeps the drawn cells only, so an undrawn row has none); a subclass may leave more out (a folded level). @returns {HTMLTableRowElement[]} */
  shownRows() { return this.allRows(); }

  /** The drawn cells, row by row, rows with none left out. @returns {HTMLElement[][]} */
  cells() { return this.shownRows().map((r) => /** @type {HTMLElement[]} */ ([...r.cells]).filter(drawn)).filter((r) => r.length); }

  /** The cell of this grid an element is, or is inside. @param {EventTarget | null} el @returns {HTMLElement | null} */
  cellOf(el) {
    const t = this.table();
    if (!t || !(el instanceof Element)) return null;
    for (let e = /** @type {Element | null} */ (el); e && e !== t; e = e.parentElement) {
      if ((e.localName === 'td' || e.localName === 'th') && e.parentElement?.localName === 'tr' && /** @type {HTMLTableRowElement} */ (e.parentElement).closest('table') === t) return /** @type {HTMLElement} */ (e);
    }
    return null;
  }

  /** Where a cell is among the drawn cells. @param {HTMLElement} cell @returns {[number, number]} */
  #where(cell) {
    const grid = this.cells();
    for (let r = 0; r < grid.length; r++) { const c = grid[r].indexOf(cell); if (c >= 0) return [r, c]; }
    return [-1, -1];
  }

  /** The records of the grid's observer: a style or class counts only on a part of the table; a removal of the focused cell is noted; a change of a cell's own tabindex is the grid's own write and counts for nothing. @param {MutationRecord[]} records */
  #onRecords(records) {
    const was = this.#was;
    let bump = false;
    for (const rec of records) {
      if (rec.type === 'attributes' && (rec.attributeName === 'style' || rec.attributeName === 'class') && !PARTS.has(/** @type {Element} */ (rec.target).localName)) continue;
      if (rec.type === 'attributes' && rec.attributeName === 'tabindex' && this.#ownCell(/** @type {Element} */ (rec.target))) continue;
      bump = true;
      if (was) for (const n of rec.removedNodes) if (n === was.cell || n.contains(was.cell)) this.#removed = true;
    }
    if (bump) { this.tick.value++; this.#recover(); }
  }

  /** Whether an element is a cell of this grid's own table: the roving write on it is the grid's own, and a nested grid's cells are not. @param {Element} el */
  #ownCell(el) { return (el.localName === 'td' || el.localName === 'th') && el.closest('table') === this.table(); }

  /** Takes the observer's pending records now. */
  #drain() { const records = this.#observer?.takeRecords(); if (records?.length) this.#onRecords(records); }

  /** Focus left with the cell (or focusable row) it was on: put it on the drawn cell at the same row and column, clamped; a cell that was moved (taken out and put back) takes it again. */
  #recover() {
    const was = this.#was;
    if (!was) return;
    if (drawn(was.cell) && this.contains(was.cell)) {
      const a = document.activeElement;
      if (this.#removed && (!a || a === document.body)) (was.ctl && was.cell.contains(was.ctl) && drawn(was.ctl) ? was.ctl : was.cell).focus();
      this.#removed = false;
      return;
    }
    const a = document.activeElement;
    if (a && a !== document.body && a !== was.cell && !was.cell.contains(a)) { this.#was = null; return; }
    const grid = this.cells();
    if (!grid.length) { this.#was = null; return; }
    const row = grid[Math.min(was.r, grid.length - 1)];
    row[Math.min(was.c, row.length - 1)].focus();
  }

  connected() {
    // Rows and cells added, removed or hidden, and a tabindex or a name changed, re-run what reads tick.
    this.use((/** @type {HTMLElement} */ root) => {
      const observer = this.#observer = new MutationObserver((records) => this.#onRecords(records));
      observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['hidden', 'style', 'class', 'tabindex', 'aria-label', 'aria-labelledby', 'aria-level', 'data-value', 'data-folded'] });
      return () => { observer.disconnect(); this.#observer = null; };
    });

    // The roles, the table's name and the controls' tabindex.
    this.effect(() => {
      const rows = this.allRows(), t = this.table();
      if (!t) return;
      if (!this.#met.has(t)) { this.#met.add(t); if (!t.hasAttribute('aria-label') && !t.hasAttribute('aria-labelledby')) this.#named.add(t); }
      if (!t.hasAttribute('role')) t.setAttribute('role', this.gridRole);
      if (this.#named.has(t)) for (const a of ['aria-label', 'aria-labelledby']) attr(t, a, this.getAttribute(a));
      for (const r of rows) {
        if (!r.hasAttribute('role')) r.setAttribute('role', 'row');
        for (const c of r.cells) {
          if (!c.hasAttribute('role')) c.setAttribute('role', c.localName === 'td' ? 'gridcell' : r.parentElement?.localName === 'thead' ? 'columnheader' : 'rowheader');
          for (const f of /** @type {NodeListOf<HTMLElement>} */ (c.querySelectorAll(FOCUSABLE))) {
            // A tabindex the author wrote is theirs; one the kit writes (data-tabindex="kit" from tabStop(), "roving" from roving()) is not.
            if (!this.#kept.has(f)) { this.#kept.add(f); if (!f.hasAttribute('tabindex') || f.dataset.tabindex === 'kit' || f.dataset.tabindex === 'roving') this.#managed.add(f); }
            if (this.#managed.has(f) && (f.tabIndex !== -1 || !f.hasAttribute('tabindex'))) f.tabIndex = -1;
          }
        }
      }
    });

    this.listen(this, 'focusin', (/** @type {FocusEvent} */ event) => {
      // A cell, or a row that takes focus itself (a tree grid's body row, which leads its cells): #where finds it among cells() or not at all.
      const t = event.target, row = t instanceof HTMLElement && t.localName === 'tr' && t.closest('table') === this.table() ? t : null;
      const cell = this.cellOf(t) ?? row;
      if (!cell) return;
      const [r, c] = this.#where(cell);
      this.#was = r < 0 ? null : { cell, ctl: event.target === cell ? null : /** @type {HTMLElement} */ (event.target), r, c };
      this.#removed = false;
      if (event.target === cell) reveal(cell);
    });
    this.listen(this, 'focusout', (/** @type {FocusEvent} */ event) => {
      const to = /** @type {Node | null} */ (event.relatedTarget);
      if (to && this.contains(to)) return;
      // Focus left the grid: by a person (the cell is still drawn), or with its cell (hidden or removed), which #recover mends.
      queueMicrotask(() => {
        // Focus is back inside already: the grid's recovery moved it before this ran (Chromium blurs a hidden focused element late), so #was is the new one's.
        if (this.contains(document.activeElement)) return;
        const before = this.#was;
        this.#drain();
        if (this.#was !== before) return; // the pending records moved the focus already
        if (this.#was && drawn(this.#was.cell) && this.contains(this.#was.cell) && !this.#removed) this.#was = null; else this.#recover();
      });
    });

    // Into a cell and back out. Registered before gridNav, which reads only a key whose target is a cell.
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ event) => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const cell = this.cellOf(event.target);
      if (!cell) return;
      if ((event.key === 'Enter' || event.key === 'F2') && event.target === cell) {
        const inner = /** @type {HTMLElement[]} */ ([...cell.querySelectorAll(FOCUSABLE)]).find((f) => drawn(f) && !(/** @type {any} */ (f).disabled) && f.getAttribute('aria-disabled') !== 'true');
        if (!inner) return;
        event.preventDefault();
        inner.focus();
      } else if (event.key === 'Escape' && event.target !== cell) {
        event.preventDefault();
        cell.focus();
      }
    });

    this.use(gridNav, { rows: () => this.cells(), parts: (el) => PARTS.has(el.localName) });
  }
}
