// @ts-check
/**
 * block-index.js: BlockIndex, the class of <block-index>. Importing it registers nothing; index.define.js does. It is not index.js,
 * which check refuses as a barrel.
 *
 *   <block-index>
 *     <ui-input data-part="search" type="search" aria-label="Filter"></ui-input>        optional, first
 *     <table class="index" data-part="table">…<tbody>
 *       <tr><td><a href="#/components/switch">switch</a>
 *               <template data-part="preview"><ui-switch aria-label="Wi-Fi"></ui-switch></template>
 *               <ui-button data-part="preview-button" tabindex="-1" size="sm">Preview</ui-button></td>…</tr>
 *     </tbody></table>
 *     <div data-part="stage">                                                         optional, after the table; made if missing
 *       <div class="preview" data-part="preview" popover="manual"></div>               optional, in the stage; made if missing
 *     </div>
 *   </block-index>
 *
 * Groups: a table may hold several tbody, each starting with a heading row, a tr whose only cell is a th[scope="rowgroup"] (it may hold a link: with no
 * tabindex it is a Tab stop of its own, before its group's rows; with tabindex="-1" it is a pointer's only. Either way the arrows move between data rows only).
 * A heading row is not a data row: it is never matched by the search, never counted, never an item of the arrows and has no preview. The block hides it
 * (with `hidden`, written and removed by it) while no row of its tbody is shown, so a group with no match hides with its heading.
 *
 * Rows: one Tab stop. The roving item of a row is the first a[href] of its row (core/roving.js, focus mode): Up, Down,
 * Home, End and the Page keys move between the rows shown (no `hidden` on or above them, not display: none; a closed dialog
 * around the block does not count, so the tab stop is written before it opens); Enter is the link's own. A row that is not drawn (its own
 * `hidden`, an ancestor's, display: none; visibility: hidden for its preview, drawnOnPage in core/roving.js) is never an item, never focused and never matched. Down in the search goes to the first
 * drawn row; Up on the first drawn row goes back to the search.
 *
 * Search: each `input` of the search filters the body rows by their text (case-insensitive, white space collapsed, the preview
 * button's text left out). A row that does not match gets `hidden`, written by the block and removed by it; a row the author hid stays
 * hidden and is not counted. `count` reads the rows shown; the state `filtered` is on while the query is not empty, and the count is
 * announced (core/live.js).
 *
 * Preview: a row's template is cloned into the preview part when it opens and the part is emptied when it closes. Where it opens is the
 * stylesheet's: the block is a grid of the list (search, table) and the stage beside it, whose track is the rest of the block past the list's
 * width where that holds the preview's least width and the list its least (index.css), and 0 where it does not. The block reads the stage's
 * computed width (core/fit.js; kept while the block has no box) when it opens a preview and when it or its stage resizes (a property or the text size can flip the clamp alone):
 *   - On a stage (state `staged`): the list is a column of names (the stylesheet draws each row's first cell only, which must hold its link), and
 *     the preview loses its `popover` attribute and stands in flow in the stage, which is sticky and as tall as the view (a property), so what it
 *     shows is centred in what shows of the stage, whatever the row's height or place. It shows the row's caption, a p per other cell with text,
 *     copied from the cells the list no longer draws (so each sentence is in the accessibility tree once: on the stage, for the row shown), and
 *     under it the card, a div[data-part=card] holding the template's clone. A row with no template shows its caption alone; a row with neither
 *     shows nothing. Leaving the rows keeps it: the stage shows the last row opened. A scroll does not close it (it is not tied to its row).
 *   - With no stage it FLOATS, and only for a row with a template, which it holds alone (no caption: the row draws every cell): a popover="manual"
 *     anchored to the row (core/popup.js), placed by the preview pattern beside the row, else under or
 *     over it at its end edge, over the other rows, which do not move. Leaving the row and the preview closes one the pointer opened after
 *     `delay` ms, so the gap can be crossed; it closes when its row leaves view (checked at each scroll, against the viewport and every box
 *     that clips the row).
 * A switch between the two while a preview is open moves the specimen's own nodes (#move): focus inside it stays on its control.
 * Either way it is one layer of the document's stack (core/dismiss.js, escape off) whose anchor is the row: a press outside the row and the
 * preview, or focus leaving both, closes it. The row whose preview is open carries data-previewed (the stylesheet fills it with the tint).
 * Escape is the block's, in the bubble phase of the document: while a layer is open inside the preview (:popover-open or dialog[open]: a
 * popover, a dialog, a menu, a select's list) Escape is that layer's; with none, the first Escape closes only the preview, in a modal dialog
 * too. Opening: focus on a row's item (a key, a script or a press) at once, and reveals the whole row; a mouse or pen press on a row at once;
 * a mouse or pen resting on a row after `delay` ms, on a stage and floating alike. A pointerover made by a scroll, a change of layout or the
 * block's own arrival under a resting pointer opens nothing until it moves; entering the preview cancels any pending open and close. A touch
 * opens nothing by hovering or pressing: the preview button does (a click toggles it; the stylesheet draws the button only where the primary pointer cannot hover). The latest of these wins. After Escape the
 * next hover opens again. Closing with focus inside the preview by Escape or the button puts focus back on the row's item. Tab from the row
 * reaches the preview's controls and leaves past them: nothing traps. The controls come right after their row whatever stands between (a group
 * heading's link that is a Tab stop): Tab from the row goes to the first, Shift+Tab from the first back to the row, Tab from the last to the
 * table's next stop after the row, or, with none, on past the block as the browser goes. State `previewing` while it is open.
 */
import { UIElement } from '../../core/element.js';
import { roving, drawnOnPage as drawn } from '../../core/roving.js';
import { fit, lengths } from '../../core/fit.js';
import { anchorPopup } from '../../core/popup.js';
import { dismissable } from '../../core/dismiss.js';
import { announce } from '../../core/live.js';
import { mount } from '../../core/jsx.js';
import { Caption, Card } from './index.view.js';

/** Whether any of the row is inside the viewport and every box that clips it (overflow other than visible). @param {Element} row */
const inView = (row) => {
  const r = row.getBoundingClientRect(), doc = row.ownerDocument;
  let top = Math.max(r.top, 0), left = Math.max(r.left, 0), bottom = Math.min(r.bottom, doc.documentElement.clientHeight), right = Math.min(r.right, doc.documentElement.clientWidth);
  for (let el = row.parentElement; el && el !== doc.documentElement; el = el.parentElement) {
    const cs = getComputedStyle(el);
    if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
    const c = el.getBoundingClientRect();
    top = Math.max(top, c.top); left = Math.max(left, c.left); bottom = Math.min(bottom, c.bottom); right = Math.min(right, c.right);
  }
  return bottom > top && right > left;
};
/** Shown by the block and the author: no `hidden` on it or above it and not display: none itself. A row inside a closed dialog is shown
 *  (it has no box until the dialog opens), so its link is a roving item and the tab stop is written before showModal(). @param {Element} el */
const shown = (el) => !el.closest('[hidden]') && getComputedStyle(el).display !== 'none';
/** The Tab stops in a box, in document order: drawn, enabled, tabindex 0 or more, outside an inert part. @param {Element | null | undefined} root @returns {HTMLElement[]} */
const tabStops = (root) => (root ? /** @type {HTMLElement[]} */ ([...root.querySelectorAll('*')]).filter((el) => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]') && el.checkVisibility({ visibilityProperty: true })) : []);
/** A group heading: a row whose cell is a th[scope=rowgroup] (see the header). @param {HTMLTableRowElement} row */
const isHeading = (row) => !!row.querySelector(':scope > th[scope="rowgroup"]');
/** The row's text without the preview button's, lower case, white space collapsed. @param {HTMLTableRowElement} row */
const textOf = (row) => {
  let s = '';
  const walk = row.ownerDocument.createTreeWalker(row, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (!n.parentElement?.closest('[data-part="preview-button"]')) s += ` ${n.nodeValue}`;
  return s.replace(/\s+/g, ' ').trim().toLowerCase();
};

export class BlockIndex extends UIElement {
  /** The announcement after a search (locale.js): the page's table for the nearest lang, else this English. */
  static phrases = { shownCount: '{count} shown', allShown: 'All shown' };
  static props = { delay: { type: Number, default: 150 } };
  /** @type {Record<string, import('../../core/element.js').PartDefinition>} */
  static parts = {
    stage: { tag: 'div', at: 'end' },
    preview: { tag: 'div', in: 'stage', attrs: { class: 'preview', popover: 'manual' } },
  };

  /** @type {HTMLTableRowElement | null} The row whose preview is open. */
  #row = null;
  /** @type {'focus' | 'pointer' | 'press' | 'button' | null} What opened it. */
  #by = null;
  /** @type {(() => void) | null} Takes the open preview off the document's stack. */
  #undismiss = null;
  /** @type {(() => void) | null} Releases the open preview's anchor (floating only). */
  #release = null;
  /** @type {(() => void) | undefined} Cancels the pending open after the hover delay. */
  #openTimer;
  /** @type {(() => void) | undefined} Cancels the pending close after the hover delay. */
  #closeTimer;
  /** Rows the block hid. @type {WeakSet<HTMLTableRowElement>} */
  #hid = new WeakSet();
  #query = '';
  /** Whether the open preview stands on the stage (true) or floats (false). */
  #staged = false;
  /** Where the pointer last moved, in the viewport: a pointerover at the same point was made by the page moving under a resting pointer. '' until it moves: the block may have come under one. */
  #at = '';
  /** True while #close puts focus back on the row's item, so that focus does not open the preview again. */
  #refocusing = false;

  get #search() { return /** @type {any} */ (this.querySelector(':scope > [data-part="search"]')); }
  get #table() { return /** @type {HTMLTableElement | null} */ (this.querySelector(':scope > table[data-part="table"]')); }
  get #stage() { return /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="stage"]')); }
  /** Every body row, drawn or not. @returns {HTMLTableRowElement[]} */
  get #rows() { const t = this.#table; return t ? [...t.tBodies].flatMap((b) => [...b.rows]).filter((r) => !isHeading(r)) : []; }
  /** The group heading rows, by tbody. @returns {[HTMLTableRowElement, HTMLTableRowElement[]][]} */
  get #groups() { const t = this.#table; return t ? [...t.tBodies].map((b) => [...b.rows]).map((rows) => /** @type {[HTMLTableRowElement, HTMLTableRowElement[]]} */ ([rows.find(isHeading), rows.filter((r) => !isHeading(r))])).filter(([h]) => !!h) : []; }
  /** @param {HTMLTableRowElement} row @returns {HTMLElement | null} */
  #itemOf(row) { return /** @type {HTMLElement | null} */ (row.querySelector('a[href]') ?? null); }
  /** The rows shown: drawn and matched. */
  get count() { return this.#rows.filter(shown).length; }
  /** The row whose preview is open, or null. */
  get previewRow() { return this.#row; }
  /** Whether the stage is drawn: the stylesheet gives it a track where it holds the preview's width, else none. */
  get #roomy() { const st = this.#stage, l = st && lengths(st); return !!l && l.width > 0.5; }

  connected() {
    this.ensurePart('stage');
    const items = () => /** @type {HTMLElement[]} */ (this.#rows.filter(shown).map((r) => this.#itemOf(r)).filter(Boolean));
    const rowOf = (/** @type {EventTarget | null} */ t) => {
      const table = this.#table, el = t instanceof Element ? t : null;
      const row = /** @type {HTMLTableRowElement | null} */ (el?.closest('tr') ?? null);
      return row && table && row.parentElement?.parentElement === table && row.parentElement.localName === 'tbody' && !isHeading(row) && shown(row) ? row : null;
    };
    const inPreview = (/** @type {EventTarget | null} */ t) => { const p = this.#preview(false); return !!p && t instanceof Node && p.contains(t); };

    // Before roving: Up on the first row goes to the search; Down in the search goes to the first row.
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ e) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const search = this.#search, all = items();
      if (e.key === 'ArrowDown' && search && search.contains(e.target) && all.length) { e.preventDefault(); all[0].focus(); }
      else if (e.key === 'ArrowUp' && search && all.length && e.target === all[0]) { e.preventDefault(); search.focus(); }
    });
    this.use(roving, { items, orientation: 'vertical' });
    // The stage's width decides `staged`; with no box (the block or an ancestor hidden, a closed dialog) there is no verdict and the state, the
    // open row and the stage stay. The viewport maths of #fit() is placement and stays its own; it runs after each write.
    this.use(fit, {
      observe: () => { const st = this.#stage; return st ? [st] : []; },
      // The verdict holds the stage's height too, so a stage that grows or shrinks (the list filtered) is written, and #fit() reruns.
      read: (drawn) => { if (!drawn) return undefined; const st = this.#stage, l = st && lengths(st); return { roomy: !!l && l.width > 0.5, height: l ? l.height : 0 }; },
      write: (/** @type {{ roomy: boolean }} */ v) => this.#syncStage(v.roomy),
    });

    this.listen(this, 'input', (/** @type {Event} */ e) => { const s = this.#search; if (s && s.contains(/** @type {Node} */ (e.target))) this.#filter(String(s.value ?? ''), true); });
    this.#filter(String(this.#search?.value ?? ''), false);

    this.listen(this, 'focusin', (/** @type {FocusEvent} */ e) => {
      const row = rowOf(e.target);
      if (!row || e.target !== this.#itemOf(row) || this.#refocusing) return;
      // The browser reveals the link only: reveal the whole row, by the least amount, so its ring is not cut at a scroller's edge.
      row.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      this.#clearTimers(); this.#open(row, 'focus');
    });

    // A mouse or pen press on a row opens its preview at once (the press's focus on the link would too); a touch press opens nothing, so a
    // finger that scrolls the list opens nothing. The preview never covers its own row, so it cannot take the link's click.
    this.listen(this, 'pointerdown', (/** @type {PointerEvent} */ e) => {
      this.#openTimer?.();
      if (e.pointerType === 'touch' || e.button !== 0) return;
      const row = rowOf(e.target);
      if (!row || (e.target instanceof Element && e.target.closest('[data-part="preview-button"]'))) return;
      this.#open(row, 'press');
    });
    // A scroll anywhere (capture: scroll does not bubble) that takes a floating preview's row out of view closes it. A stage keeps its row's.
    this.listen(this.ownerDocument, 'scroll', () => { if (this.#row && !this.#staged && !inView(this.#row)) this.#close(null); }, { capture: true, passive: true });
    // A stage's group follows the part of the stage in the window: refit at each scroll, once a frame.
    /** @type {(() => void) | null} */
    let frame = null;
    const refit = () => { if (!this.#staged || frame) return; frame = this.#later(() => { frame = null; this.#fit(); }); };
    const win = this.ownerDocument.defaultView;
    if (win) { this.listen(win, 'scroll', refit, { capture: true, passive: true }); this.listen(win, 'resize', refit, { passive: true }); }
    // The connection's end: the frame and the timers are dropped and the preview closes.
    this.effect(() => () => { frame?.(); this.#clearTimers(); this.#close(null); });
    /** The person points at something in the block: a row opens after the delay. */
    const point = (/** @type {PointerEvent} */ e) => {
      if (e.pointerType === 'touch') return;
      // Into the preview: keep it, and open no row the pointer grazed on the way.
      if (inPreview(e.target)) { this.#clearTimers(); return; }
      const row = rowOf(e.target);
      if (row && row === this.#row) { this.#clearTimers(); return; }
      this.#openTimer?.();
      if (row) this.#openTimer = this.#later(() => { if (this.isConnected && drawn(row)) this.#open(row, 'pointer'); }, this.delay);
      else this.#leave();
    };
    this.listen(this.ownerDocument, 'pointermove', (/** @type {PointerEvent} */ e) => {
      const first = !this.#at;
      this.#at = `${e.clientX},${e.clientY}`;
      if (first && e.target instanceof Node && this.contains(e.target)) point(e); // its pointerover came before it was known to move
    }, { capture: true });
    // Escape in the bubble phase of the document, not dismiss.js's capture: a layer open inside the preview (a ui-select's list) takes
    // its Escape first and stops it. preventDefault keeps a modal dialog around the block open; its next Escape is the dialog's.
    this.listen(this.ownerDocument, 'keydown', (/** @type {KeyboardEvent} */ e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || !this.#row) return;
      // A layer open inside the preview (a popover, a dialog, a list) takes this Escape from the browser after the dispatch: leave it.
      if (this.#preview(false)?.querySelector(':popover-open, dialog[open]')) return;
      e.preventDefault();
      this.#close('escape');
    });

    // Tab with a preview open: its controls are next after their row (see the header). Alt is allowed: WebKit's Option+Tab is its Tab to links.
    this.listen(this, 'keydown', (/** @type {KeyboardEvent} */ e) => {
      if (e.key !== 'Tab' || e.defaultPrevented || e.ctrlKey || e.metaKey || !this.#row) return;
      const item = this.#itemOf(this.#row), stops = tabStops(this.#preview(false));
      if (!item || !stops.length) return;
      /** @type {HTMLElement | null | undefined} */
      let to = null;
      if (!e.shiftKey && e.target === item) to = stops[0];
      else if (e.shiftKey && e.target === stops[0]) to = item;
      else if (!e.shiftKey && e.target === stops.at(-1)) to = tabStops(this.#table).find((el) => !!(item.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING));
      if (to) { e.preventDefault(); to.focus(); }
    });

    this.listen(this, 'click', (/** @type {MouseEvent} */ e) => {
      const button = e.target instanceof Element ? e.target.closest('[data-part="preview-button"]') : null;
      const row = button && rowOf(button);
      if (!row) return;
      this.#clearTimers();
      if (this.#row === row) this.#close('button'); else this.#open(row, 'button');
    });

    this.listen(this, 'pointerover', (/** @type {PointerEvent} */ e) => {
      // A scroll or a change of layout under a resting pointer moves rows under it: that is not the person pointing (WebKit fires pointerover then).
      if (!inPreview(e.target) && (!this.#at || `${e.clientX},${e.clientY}` === this.#at)) return;
      point(e);
    });
    this.listen(this, 'pointerout', (/** @type {PointerEvent} */ e) => {
      if (e.pointerType === 'touch') return;
      const to = /** @type {Node | null} */ (e.relatedTarget);
      if (to && this.contains(to)) return; // pointerover of what it entered decides
      this.#openTimer?.();
      this.#leave();
    });
  }

  /** On the stage, the group (caption and specimen) fills the part of the stage that is in the window, less one stage padding each side, so the
   *  specimen is centred in what shows even where the stage is not stuck (a low stage on Home, the list's end). A stuck stage is the window.
   *  The group is sticky inside the stage, so its start follows the window's top. Written as an inline block size, since it is a length of the
   *  moment; the stylesheet's block size is the answer while nothing is measured. */
  #fit() {
    const st = this.#stage, pv = this.#preview(false);
    if (!st || !pv || !this.#staged || pv.hasAttribute('popover')) return;
    const win = this.ownerDocument.defaultView, r = st.getBoundingClientRect();
    if (!win) return;
    const pad = parseFloat(win.getComputedStyle(pv).marginBlockStart) || 0;
    // What clips the stage: the window and each scrolling ancestor (the site's modal index scrolls inside its dialog).
    let top = Math.max(0, r.top), bottom = Math.min(win.innerHeight, r.bottom);
    for (let a = st.parentElement; a && a !== this.ownerDocument.documentElement; a = a.parentElement) {
      if (win.getComputedStyle(a).overflowY === 'visible') continue;
      const c = a.getBoundingClientRect(); top = Math.max(top, c.top + a.clientTop); bottom = Math.min(bottom, c.top + a.clientTop + a.clientHeight);
    }
    const seen = Math.max(0, bottom - top);
    const size = `${Math.max(0, seen - 2 * pad)}px`;
    if (pv.style.blockSize !== size) pv.style.blockSize = size;
  }

  /** Whether the block has a stage now (state `staged`); an open preview moves to where the stylesheet now puts it. */
  #syncStage(/** @type {boolean} */ roomy) {
    this.state('staged', roomy);
    const row = this.#row, by = this.#by;
    if (row && by && roomy !== this.#staged) this.#move(row, by);
    this.#fit();
  }

  /** Moves the open preview between the stage and the float. The specimen's own nodes go along, so what was done in it stays done, and focus
   *  inside it returns to the control that had it; focus on what does not go along (a link in the stage's caption) goes to the row's item. */
  #move(/** @type {HTMLTableRowElement} */ row, /** @type {'focus' | 'pointer' | 'press' | 'button'} */ by) {
    const preview = this.#preview(false), active = /** @type {HTMLElement | null} */ (this.ownerDocument.activeElement);
    const held = preview?.contains(active) ? active : null;
    const from = this.#staged ? preview?.querySelector(':scope > [data-part="card"]') : preview;
    // A row with no template has no card, and nothing to take along.
    const kept = from && row.querySelector('template[data-part="preview"]') ? this.ownerDocument.createDocumentFragment() : null;
    kept?.append(...from.childNodes);
    this.#close(null);
    this.#open(row, by, kept);
    if (!held) return;
    held.focus({ preventScroll: true });
    if (this.ownerDocument.activeElement !== held) {
      this.#refocusing = true;
      try { this.#itemOf(row)?.focus(); } finally { this.#refocusing = false; }
    }
  }

  /**
   * Runs `run` after `ms` (the next frame with none; a task while the document is hidden, which draws none), and `settled` waits for it.
   * @param {() => void} run @param {number} [ms] @returns {() => void} Cancels it: the wait ends then too.
   */
  #later(run, ms) {
    let stop = () => {};
    this.hold(new Promise((resolve) => {
      const done = () => { stop = () => {}; resolve(undefined); };
      const fire = () => { done(); run(); };
      if (ms !== undefined || this.ownerDocument.hidden) { const id = setTimeout(fire, ms ?? 0); stop = () => { clearTimeout(id); done(); }; }
      else { const id = requestAnimationFrame(fire); stop = () => { cancelAnimationFrame(id); done(); }; }
    }));
    return () => stop();
  }

  #clearTimers() { this.#openTimer?.(); this.#closeTimer?.(); }

  /** The pointer left the rows and the preview: a floating preview it opened closes after the delay; a stage keeps it. */
  #leave() {
    if (this.#by !== 'pointer' || this.#staged) return;
    this.#closeTimer?.();
    this.#closeTimer = this.#later(() => { if (this.#by === 'pointer' && !this.#staged) this.#close(null); }, this.delay);
  }

  /** The preview part, in the stage; `make` creates the stage and the preview when the author wrote none. @param {boolean} make @returns {HTMLElement | null} */
  #preview(make) {
    const own = /** @type {HTMLElement | null} */ (this.#stage?.querySelector(':scope > [data-part="preview"]') ?? null);
    if (own || !make) return own;
    return /** @type {HTMLElement} */ (this.ensurePart('preview'));
  }

  /** @param {string} raw @param {boolean} say */
  #filter(raw, say) {
    const q = raw.replace(/\s+/g, ' ').trim().toLowerCase();
    if (q === this.#query && !say) return;
    this.#query = q;
    // A row the author hid is hidden and not in #hid: neither branch touches it, so it stays hidden and is never counted.
    for (const row of this.#rows) {
      const show = !q || textOf(row).includes(q);
      if (show && this.#hid.has(row)) { this.#hid.delete(row); row.hidden = false; }
      else if (!show && !row.hidden) { this.#hid.add(row); row.hidden = true; }
    }
    // A heading shows while a row of its group does; a heading the author hid stays hidden.
    for (const [heading, rows] of this.#groups) {
      const show = rows.some(shown);
      if (show && this.#hid.has(heading)) { this.#hid.delete(heading); heading.hidden = false; }
      else if (!show && !heading.hidden) { this.#hid.add(heading); heading.hidden = true; }
    }
    this.state('filtered', !!q);
    if (this.#row && !shown(this.#row)) this.#close(null);
    if (say) announce(q ? this.phrase('shownCount', { count: this.count }) : this.phrase('allShown'));
  }

  /** The caption a row shows on the stage: a div[data-part=caption] holding a p per cell other than its link's that has text, each a copy of that cell's
   *  content (its data-part marks dropped), in the cells' order; null when no other cell has text. @param {HTMLTableRowElement} row @returns {HTMLElement | null} */
  #captionOf(row) {
    const own = this.#itemOf(row)?.closest('td, th');
    const doc = this.ownerDocument;
    const lines = [...row.cells].filter((c) => c !== own && (c.textContent ?? '').trim()).map((c) => {
      const copy = doc.createDocumentFragment();
      for (const n of c.childNodes) copy.append(n.cloneNode(true));
      copy.querySelectorAll('template, [data-part="preview-button"]').forEach((x) => x.remove());
      copy.querySelectorAll('[data-part]').forEach((x) => x.removeAttribute('data-part'));
      return copy;
    });
    if (!lines.length) return null;
    return this.#draw(Caption({ lines }));
  }

  /** Mounts a description of the view into a fragment and returns the element it made. @param {unknown} description @returns {HTMLElement | null} */
  #draw(description) {
    const from = this.ownerDocument.createDocumentFragment();
    mount(description, /** @type {any} */ (from));
    return /** @type {HTMLElement | null} */ (from.firstElementChild);
  }

  /** `kept` is the specimen to show in place of a new clone of the row's template (#move).
   *  @param {HTMLTableRowElement} row @param {'focus' | 'pointer' | 'press' | 'button'} by @param {DocumentFragment | null} [kept] */
  #open(row, by, kept) {
    if (this.#row === row) { if (by !== 'pointer') this.#by = by; this.#closeTimer?.(); return; }
    this.#close(null);
    if (!drawn(row)) return;
    const template = /** @type {HTMLTemplateElement | null} */ (row.querySelector('template[data-part="preview"]'));
    const staged = this.#roomy;
    this.state('staged', staged);
    // On a stage a row shows its caption and its card, or the one it has; floating, only a row with a template shows anything.
    const caption = staged ? this.#captionOf(row) : null;
    if (!template && !caption) return;
    const preview = /** @type {HTMLElement} */ (this.#preview(true));
    const specimen = () => kept ?? /** @type {HTMLTemplateElement} */ (template).content.cloneNode(true);
    if (staged) {
      const card = template ? this.#draw(Card({ content: specimen() })) : null;
      preview.replaceChildren(.../** @type {HTMLElement[]} */ ([caption, card].filter(Boolean)));
      // On the stage: in flow, no popover; the stylesheet draws it while the block is previewing.
      preview.removeAttribute('popover');
    } else if (template) {
      preview.replaceChildren(specimen());
      if (preview.getAttribute('popover') !== 'manual') preview.setAttribute('popover', 'manual');
      const release = anchorPopup(preview, row);
      try { preview.showPopover(); } catch { release(); preview.replaceChildren(); return; }
      this.#release = release;
    }
    this.#row = row;
    this.#by = by;
    this.#staged = staged;
    row.setAttribute('data-previewed', '');
    this.#fit();
    this.#undismiss = dismissable(preview, { escape: false, anchor: row, onDismiss: (reason) => { this.#undismiss = null; this.#close(reason); } });
    this.state('previewing', true);
  }

  /** @param {'escape' | 'outside' | 'focus' | 'button' | null} reason */
  #close(reason) {
    const row = this.#row;
    if (!row) return;
    const preview = this.#preview(false);
    const held = !!preview && preview.contains(this.ownerDocument.activeElement);
    this.#row = null;
    this.#by = null;
    this.#closeTimer?.();
    this.#undismiss?.();
    this.#undismiss = null;
    row.removeAttribute('data-previewed');
    if (preview) {
      try { if (preview.matches(':popover-open')) preview.hidePopover(); } catch { /* not a popover */ }
      preview.replaceChildren();
      preview.style.removeProperty('block-size');
      // At rest the part is as the author wrote it: an empty manual popover.
      if (preview.getAttribute('popover') !== 'manual') preview.setAttribute('popover', 'manual');
    }
    this.#release?.();
    this.#release = null;
    this.#staged = false;
    this.state('previewing', false);
    if (held && (reason === 'escape' || reason === 'button') && drawn(row)) {
      this.#refocusing = true;
      try { this.#itemOf(row)?.focus(); } finally { this.#refocusing = false; }
    }
  }
}
