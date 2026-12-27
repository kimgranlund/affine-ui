// @ts-check
/**
 * roving.js: the arrow-key movement of a composite (a radio group, a menu, tabs, a listbox, a tree, a toolbar) and of a
 * grid. It imports signals.js. Each is a behaviour: mount it with this.use(roving, options), as press() in
 * kit/components/shared.js is; what it returns is its cleanup, which this.use runs on disconnect.
 *
 *   roving(root, options) → cleanup
 *     items: () => HTMLElement[]   every item a move may land on, in order, disabled ones included; leave out, or name in `disabled`,
 *                                  an item that is not drawn. Read at each key. Roving itself tests only where it puts the tab stop (below).
 *     orientation = 'vertical'     'vertical': Up and Down; 'horizontal': Left and Right; 'both': all four, Down and Right
 *                                  forward. Left and Right are logical: Left is forward where the items' container (the parent of the item, or root in active mode) computes `direction: rtl`. An item's own `dir` does not count: its container draws it.
 *     wrap = false                 an arrow past the last enabled item goes to the first, and back.
 *     page = 10                    Page Down and Page Up move this many enabled items, clamped, never wrapping; 0 leaves them alone.
 *     ends = true                  Home and End go to the first and last enabled item; false leaves them alone.
 *     mode = 'focus'               'focus': the items hold focus, and exactly one enabled item has tabindex 0 (the tab stop),
 *                                  the others -1; a move focuses the item. Roving owns the items' tabindex in this mode.
 *                                  'active': focus stays on root, which handles keys only when it is the event's target; a
 *                                  move calls active.set and writes no tabindex (the component writes aria-activedescendant).
 *     active?: { get(): HTMLElement | null, set?(item, event): void }
 *                                  the current item. Required in active mode, with set. In focus mode, optional: get() names
 *                                  the tab stop (a radio group's checked radio) and set, if given, is called on a move; without
 *                                  it the tab stop is the item last focused (by a move, a click or a script), else the first.
 *                                  A tab stop that is disabled or gone gives way to the first enabled item. In focus mode an item that cannot
 *                                  take focus when the stop is assigned (hidden, display: none, visibility: hidden, or inside [inert]) is
 *                                  never the stop: the first enabled item that can take it is; when none can (the whole composite undrawn, a
 *                                  closed popup), the first enabled item keeps it, and when root gains a box (the dialog, details or popup
 *                                  around it opens; root's ResizeObserver) the stop is chosen again. A stop made undrawn by a stylesheet
 *                                  while root keeps its size, a root with no box of its own to observe (display: contents, an inline element, a zero-size box), or an ancestor's visibility or inert changing, is seen only at the next re-run (below).
 *                                  A move does not test this: give items() only drawn items.
 *     disabled?: (item) => boolean an item to skip. No move ever lands on one. If every item is disabled, no item has tabindex 0.
 *     dir?: Element                what the arrows' direction is read from, in place of the item's container: a toolbar's row runs one way, whatever `dir` a group in it has.
 *     release = false              focus mode: an item that leaves items(), or that root lets go of when the behaviour is cleaned up, gets its own Tab stop back (0 for a kit control,
 *                                  no tabindex for a native one) instead of -1, unless another roving has taken it since. For a root whose items() holds every item it owns,
 *                                  the undrawn ones named in `disabled`; without it an item merely hidden would become a second stop. It also takes over a kit control's own mark, so the control writes no tabindex of its own meanwhile.
 *     onMove?: (item, event) => void  after each move: in focus mode after item.focus() is called, in active mode after set.
 *   A move happens on a keydown with no Alt, Ctrl or Meta that no one prevented, whose target is an item (focus mode) or
 *   root (active mode). The key is then prevented, even when there is nowhere to go. From an item that is disabled, or from
 *   none, forward goes to the next enabled item after it (the first, from none) and back to the one before it (the last).
 *   No move, and no onMove, when the next item is the current one.
 *   In focus mode the tab stop is a binding: an effect that reads get() and disabled() (signals they read re-run it) and a
 *   MutationObserver on root (children, and the `disabled`, `aria-disabled`, `hidden`, `inert`, `style` and `class` attributes), so it follows items
 *   added, removed and hidden by a script. It writes a tabindex only when it differs, and exactly one item of items() is the
 *   stop after any such change: an item that leaves items() (still in root) is reset to -1, or released (above). A hide by a stylesheet rule or a
 *   media query changes no attribute, so it is seen only at the next re-run (a key, a focus or any of the above). Its first
 *   write on an item sets data-tabindex="roving" (tabStop() in components/shared.js writes "kit" or "author"), the mark by which ui-grid knows a kit control's tabindex.
 *
 *   drawnIn(root, el) → boolean              whether `el` is drawn, judged between it and `root` (root excluded): neither it nor an element above it up
 *                                  to root has the `hidden` attribute (read as an attribute: a custom element may define the property) or computes display: none, and its own visibility is not hidden or collapse (a root that is itself
 *                                  visibility: hidden does not hide it). Whatever is above root does not count, so the items of a closed popup,
 *                                  dialog or panel are still its items and the tab stop is written before it opens.
 *   drawnOnPage(el) → boolean                whether `el` is drawn on the page, judged up to the document (L-405): connected, no `hidden` attribute on it or above it, and drawn by checkVisibility
 *                                  with visibility (no display: none above, not visibility: hidden or collapse). Where an element inside a closed dialog or popup must not count (a grid's
 *                                  cells, a nav menu's open disclosure, an index's preview row); drawnIn, which stops at a container, is what a keyed container hands roving.
 *   itemsOf(root, selector, own?) → HTMLElement[]   the elements below root that match `selector`, that root owns (with `own`, a selector for
 *                                  the container: the element's nearest `own` ancestor is root, so a nested container's items are not
 *                                  taken) and that are drawn. What a container hands roving as `items`.
 *   toolbarOf(el) → Element | null           the ui-toolbar whose arrow keys move to `el`: the nearest one around it, with no kit element, popup, native button or link between
 *                                  that owns what it holds. A ui-toggle-group, ui-join, ui-stack and ui-tier only hold. A ui-toggle-group with one mounts no roving of its own.
 *   disabledOf(el) → boolean                 an item's own disabled: its property, else its attribute (an item not upgraded yet has no
 *                                  property, and its upgrade fires nothing a container observes). A group's own disabled and a fieldset's stay the caller's.
 *
 *   gridNav(root, options) → cleanup        focus mode only; roving tabindex over the cells.
 *     rows: () => HTMLElement[][]  the cells, row by row. Read at each key.
 *     wrap = false                 Right past a row's last cell goes to the next row's first, Left before its first to the
 *                                  previous row's last. Up and Down never wrap.
 *     page = 10                    Page Down and Page Up move this many rows, clamped.
 *     parts?: (el) => boolean      the elements whose `style` or `class` may hide a row or a cell (default: every element, so any style or
 *                                  class change under root re-reads every cell). ui-grid names the table's own parts, so a style write on a
 *                                  span inside a cell costs nothing.
 *     onMove?: (cell, event) => void
 *     Keys: Left and Right within a row, logical where the cell's parent (its row, which inherits the table's) computes rtl; Up and Down to the same column in the next row, clamped to its
 *     length; Home and End to the row's first and last cell; Ctrl+Home and Ctrl+End to the first cell of the first row and
 *     the last cell of the last row. Only a keydown whose target is a cell, with no Alt or Meta (Ctrl only with Home and End).
 *     A row's first item may be the row itself (a `tr`, or role row: a treegrid's focusable row), its lead. A lead is in no column:
 *     the columns count cells only. On a lead: Down and Up go to the next and previous row that has a lead (clamped), Home and End
 *     (with or without Ctrl) to the first and last, Page Down and Page Up ten such rows; forward (Right, Left under rtl) to the row's
 *     first cell; back, nowhere (the key is still prevented: a treegrid closes or climbs before it). From a row's first cell, back
 *     goes to its lead. Up and Down from a cell go to that column's cell in the next row, or to its lead when it has no cell.
 *     Its tab stop is the item last focused (a cell or a lead), else the first; it follows items added and removed as roving's does.
 *     A re-run that finds the same items and the same stop writes no tabindex, so an outer grid that keeps this one's row at -1 is
 *     not undone. No disabled cells: a grid's cells are all focusable.
 */
import { signal, effect } from './signals.js';

const WATCH = { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'aria-disabled', 'hidden', 'inert', 'style', 'class'] };

/** Whether an item can take focus now: drawn, not visibility: hidden, in no [inert] subtree. @param {HTMLElement} el */
const focusable = (el) => el.checkVisibility({ visibilityProperty: true }) && !el.closest('[inert]');

/** @param {Element} root @param {Element} el @returns {boolean} */
export function drawnIn(root, el) {
  if (!el.isConnected) return false;
  for (let e = /** @type {Element | null} */ (el); e && e !== root; e = e.parentElement) if (e.hasAttribute('hidden') || getComputedStyle(e).display === 'none') return false;
  const own = getComputedStyle(el).visibility;
  return own === 'visible' || getComputedStyle(root).visibility !== 'visible';
}

/** @param {Element} el @returns {boolean} */
export const drawnOnPage = (el) => el.isConnected && !el.closest('[hidden]') && el.checkVisibility({ visibilityProperty: true });

/** @param {Element} root @param {string} selector @param {string} [own] @returns {HTMLElement[]} */
export const itemsOf = (root, selector, own) => /** @type {HTMLElement[]} */ ([...root.querySelectorAll(selector)].filter((el) => (!own || el.closest(own) === root) && drawnIn(root, el)));

/** The kit elements that only hold a toolbar's controls. */
const HOLDS = new Set(['ui-toggle-group', 'ui-join', 'ui-stack', 'ui-tier']);

/** @param {Element} el @returns {Element | null} */
export function toolbarOf(el) {
  for (let e = el.parentElement; e; e = e.parentElement) {
    if (e.localName === 'ui-toolbar') return e;
    if (/^(ui|block|shell)-/.test(e.localName) ? !HOLDS.has(e.localName) : e.matches('[popover], dialog, button, a[href]')) return null;
  }
  return null;
}

/** @param {Element} el @returns {boolean} */
export const disabledOf = (el) => { const own = /** @type {any} */ (el).disabled; return typeof own === 'boolean' ? own : el.hasAttribute('disabled'); };

/** Whether the keys mirror where `el` is: its computed direction. Pass what lays the items out (their parent), never an item. @param {Element} el */
const rtl = (el) => getComputedStyle(el).direction === 'rtl';

/**
 * Sets el.tabIndex only when it differs: the tab-stop observer must not see its own write. The first write marks the element
 * data-tabindex="roving" (tabStop() in components/shared.js writes a tabindex only where the mark is "kit", so it leaves a "roving" item alone), so
 * a container (ui-grid) can tell a kit control's tabindex from an author's.
 * @param {HTMLElement} el @param {number} n
 */
const setTab = (el, n) => {
  if (el.dataset.tabindex === undefined) el.dataset.tabindex = 'roving';
  if (el.tabIndex !== n || !el.hasAttribute('tabindex')) el.tabIndex = n;
};

/** The binding that wrote an item's tabindex last: only that one may give it back. @type {WeakMap<Element, object>} */
const owners = new WeakMap();

/** An item given back: a kit control's own tabStop() writes its tabindex again, a native element has none. @param {HTMLElement} el */
const release = (el) => {
  const off = /** @type {any} */ (el).isDisabled;
  if (typeof off === 'boolean') { if (el.dataset.tabindex === 'roving') el.dataset.tabindex = 'kit'; el.tabIndex = off ? -1 : 0; }
  else { delete el.dataset.tabindex; el.removeAttribute('tabindex'); }
};

/**
 * The tab-stop binding both behaviours share: one effect, re-run by the signals `stop` reads and by mutations of root.
 * With `drawn`, also by a resize of root when the stop it holds cannot take focus: root gains a box when a closed dialog, details or
 * popup around it opens, which changes nothing under root. The test is one item's and root's while the stop can take focus. A drawn root in which no item can (inside [inert], every item
 * visibility: hidden) re-walks its items at each resize: about 1 ms per 2,000 items, measured.
 * @param {HTMLElement} root @param {() => HTMLElement[]} all @param {() => HTMLElement | null} stop @param {(el: Element) => boolean} [parts] @param {boolean} [drawn] @param {boolean} [still] @param {boolean} [gives] Whether an item that leaves is released. @returns {() => void}
 */
function tabStops(root, all, stop, parts, drawn = false, still = false, gives = false) {
  const tick = signal(0), me = {};
  const give = (/** @type {HTMLElement} */ el) => { if (owners.get(el) === me) { owners.delete(el); release(el); } };
  const observer = new MutationObserver((records) => {
    if (records.some((r) => !parts || r.type !== 'attributes' || (r.attributeName !== 'style' && r.attributeName !== 'class') || parts(/** @type {Element} */ (r.target)))) tick.value++;
  });
  observer.observe(root, WATCH);
  /** The items written last time: one that has left `all()` and is still in root gets -1, so it is never a second stop when it returns. */
  let written = new Set();
  /** The item that holds the stop. @type {HTMLElement | null} */
  let held = null;
  const dispose = effect(() => {
    tick.value;
    const els = all(), s = stop(), now = new Set(els);
    // With `still`, a re-run that finds the same items and the same stop writes nothing: a container around (an outer ui-grid that keeps
    // a nested grid's row at -1) and this binding would otherwise undo each other's write for ever.
    if (still && s === held && now.size === written.size && els.every((el) => written.has(el))) return;
    for (const el of written) if (!now.has(el)) { if (gives) give(el); else if (root.contains(el)) setTab(el, -1); }
    for (const el of els) {
      owners.set(el, me);
      if (gives && el.dataset.tabindex === 'kit') el.dataset.tabindex = 'roving';
      setTab(el, el === s ? 0 : -1);
    }
    written = now;
    held = s;
  });
  const resize = drawn ? new ResizeObserver(() => { if (held && !focusable(held) && root.checkVisibility()) tick.value++; }) : null;
  resize?.observe(root);
  return () => { observer.disconnect(); resize?.disconnect(); dispose(); if (gives) for (const el of written) give(el); };
}

/**
 * @typedef {{ get(): HTMLElement | null, set?(item: HTMLElement, event: KeyboardEvent): void }} Active
 * @typedef {object} RovingOptions
 * @property {() => HTMLElement[]} items
 * @property {'vertical' | 'horizontal' | 'both'} [orientation]
 * @property {boolean} [wrap]
 * @property {number} [page]
 * @property {boolean} [ends]
 * @property {'focus' | 'active'} [mode]
 * @property {Active} [active]
 * @property {(item: HTMLElement) => boolean} [disabled]
 * @property {Element} [dir]
 * @property {boolean} [release]
 * @property {(item: HTMLElement, event: KeyboardEvent) => void} [onMove]
 */

/** @param {HTMLElement} root @param {RovingOptions} options @returns {() => void} */
export function roving(root, options) {
  const { items, orientation = 'vertical', wrap = false, page = 10, ends = true, mode = 'focus', active, onMove } = options;
  const off = (/** @type {HTMLElement} */ el) => options.disabled?.(el) ?? false;
  const enabled = () => items().filter((el) => !off(el));
  if (mode === 'active' && !active?.set) throw new TypeError('roving: active mode needs active.get and active.set');
  const abort = new AbortController();
  /** The item last focused, in focus mode without `active`. */
  const last = signal(/** @type {HTMLElement | null} */ (null));
  const current = () => (active ? active.get() : last.value);

  /** forward: +1 or -1; step: how many enabled items; may wrap only by one. @param {HTMLElement | null} from */
  const step = (from, forward, count, mayWrap) => {
    const all = items(), on = all.filter((el) => !off(el));
    if (!on.length) return null;
    const pos = from ? all.indexOf(from) : -1;
    if (pos < 0) return forward > 0 ? on[0] : on[on.length - 1];
    const ahead = forward > 0 ? on.filter((el) => all.indexOf(el) > pos) : on.filter((el) => all.indexOf(el) < pos).reverse();
    if (ahead.length) return ahead[Math.min(count, ahead.length) - 1];
    return mayWrap ? (forward > 0 ? on[0] : on[on.length - 1]) : (off(from) ? null : from);
  };

  root.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = /** @type {HTMLElement} */ (event.target);
    let from;
    if (mode === 'focus') { if (!items().includes(target)) return; from = target; }
    else { if (target !== root) return; from = current(); }
    const flip = rtl(options.dir ?? (mode === 'focus' ? target.parentElement ?? target : root)) ? -1 : 1;
    const v = orientation !== 'horizontal', h = orientation !== 'vertical';
    /** @type {HTMLElement | null | undefined} */
    let to;
    const k = event.key;
    if (v && k === 'ArrowDown') to = step(from, 1, 1, wrap);
    else if (v && k === 'ArrowUp') to = step(from, -1, 1, wrap);
    else if (h && k === 'ArrowRight') to = step(from, flip, 1, wrap);
    else if (h && k === 'ArrowLeft') to = step(from, -flip, 1, wrap);
    else if (ends && k === 'Home') to = enabled()[0] ?? null;
    else if (ends && k === 'End') to = enabled().at(-1) ?? null;
    else if (page > 0 && k === 'PageDown') to = step(from, 1, page, false);
    else if (page > 0 && k === 'PageUp') to = step(from, -1, page, false);
    else return;
    event.preventDefault();
    if (!to || to === from) return;
    if (mode === 'focus') { last.value = to; to.focus(); }
    active?.set?.(to, event);
    onMove?.(to, event);
  }, abort);

  let stops = () => {};
  if (mode === 'focus') {
    root.addEventListener('focusin', (event) => { const t = /** @type {HTMLElement} */ (event.target); if (!active && items().includes(t)) last.value = t; }, abort);
    stops = tabStops(root, items, () => {
      const s = current(), on = enabled(), can = on.filter(focusable);
      if (!can.length) return s && on.includes(s) ? s : on[0] ?? null;
      return s && can.includes(s) ? s : can[0];
    }, undefined, true, false, options.release);
  }
  return () => { abort.abort(); stops(); };
}

/**
 * @typedef {object} GridOptions
 * @property {() => HTMLElement[][]} rows
 * @property {boolean} [wrap]
 * @property {number} [page]
 * @property {(el: Element) => boolean} [parts]
 * @property {(cell: HTMLElement, event: KeyboardEvent) => void} [onMove]
 */

/** Whether an item of a grid row is the row itself (a treegrid's focusable row), not a cell. @param {Element} el */
const isRow = (el) => el.localName === 'tr' || el.getAttribute('role') === 'row';

/** @param {HTMLElement} root @param {GridOptions} options @returns {() => void} */
export function gridNav(root, options) {
  const { rows, wrap = false, page = 10, parts, onMove } = options;
  const abort = new AbortController();
  const last = signal(/** @type {HTMLElement | null} */ (null));
  const cells = () => rows().flat();
  /** @param {HTMLElement[][]} grid @param {HTMLElement} cell @returns {[number, number]} */
  const find = (grid, cell) => { for (let r = 0; r < grid.length; r++) { const c = grid[r].indexOf(cell); if (c >= 0) return [r, c]; } return [-1, -1]; };
  /** A row's lead (the row itself, first) and its cells. @param {HTMLElement[]} row */
  const split = (row) => (row.length && isRow(row[0]) ? { lead: row[0], cells: row.slice(1) } : { lead: null, cells: row });

  root.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.altKey || event.metaKey) return;
    const k = event.key, ctrl = event.ctrlKey;
    if (ctrl && k !== 'Home' && k !== 'End') return;
    const grid = rows().filter((row) => row.length), target = /** @type {HTMLElement} */ (event.target);
    const [r, c] = find(grid, target);
    if (r < 0) return;
    const flip = rtl(target.parentElement ?? target) ? -1 : 1;
    const parts = grid.map(split), here = parts[r];
    /** @type {HTMLElement | null | undefined} */
    let to;
    if (here.lead === target) {
      // On a row: Up and Down to the next and previous row that is itself focusable, Home and End (with Ctrl too) to the first and last,
      // Page Down and Page Up ten such rows, clamped; forward (Right, mirrored) to the row's first cell; back (Left) nowhere.
      const leads = parts.map((p) => p.lead).filter((x) => !!x), at = leads.indexOf(target);
      const lead = (/** @type {number} */ i) => leads[Math.max(0, Math.min(i, leads.length - 1))];
      if (k === 'ArrowDown') to = lead(at + 1);
      else if (k === 'ArrowUp') to = lead(at - 1);
      else if (k === 'Home') to = leads[0];
      else if (k === 'End') to = leads.at(-1);
      else if (page > 0 && k === 'PageDown') to = lead(at + page);
      else if (page > 0 && k === 'PageUp') to = lead(at - page);
      else if (k === (flip > 0 ? 'ArrowRight' : 'ArrowLeft')) to = here.cells[0] ?? target;
      else if (k === (flip > 0 ? 'ArrowLeft' : 'ArrowRight')) to = target;
      else return;
    } else {
      const row = here.cells, col = c - (here.lead ? 1 : 0);
      const at = (/** @type {number} */ rr, /** @type {number} */ cc) => { const g = parts[Math.max(0, Math.min(rr, parts.length - 1))]; const list = g.cells.length ? g.cells : [/** @type {HTMLElement} */ (g.lead)]; return list[Math.max(0, Math.min(cc, list.length - 1))]; };
      const across = (/** @type {number} */ d) => {
        const cc = col + d;
        if (cc >= 0 && cc < row.length) return row[cc];
        if (cc < 0 && here.lead) return here.lead; // back from a row's first cell: the row itself
        if (!wrap) return target;
        if (d > 0) return r + 1 < parts.length ? at(r + 1, 0) : target;
        return r > 0 ? (parts[r - 1].cells.at(-1) ?? target) : target;
      };
      const lastRow = parts[parts.length - 1];
      if (ctrl && k === 'Home') to = parts[0].cells[0] ?? parts[0].lead;
      else if (ctrl && k === 'End') to = lastRow.cells.at(-1) ?? lastRow.lead ?? target;
      else if (k === 'ArrowRight') to = across(flip);
      else if (k === 'ArrowLeft') to = across(-flip);
      else if (k === 'ArrowDown') to = at(r + 1, col);
      else if (k === 'ArrowUp') to = at(r - 1, col);
      else if (k === 'Home') to = row[0];
      else if (k === 'End') to = row[row.length - 1];
      else if (page > 0 && k === 'PageDown') to = at(r + page, col);
      else if (page > 0 && k === 'PageUp') to = at(r - page, col);
      else return;
    }
    event.preventDefault();
    if (!to || to === target) return;
    last.value = to;
    to.focus();
    onMove?.(to, event);
  }, abort);
  root.addEventListener('focusin', (event) => { const t = /** @type {HTMLElement} */ (event.target); if (cells().includes(t)) last.value = t; }, abort);
  const stops = tabStops(root, cells, () => { const all = cells(), s = last.value; return s && all.includes(s) ? s : all[0] ?? null; }, parts, false, true);
  return () => { abort.abort(); stops(); };
}
