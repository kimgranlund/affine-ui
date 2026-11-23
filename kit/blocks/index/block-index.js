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
 *     <div class="preview" data-part="preview" popover="manual"></div>                   optional, after the table; made if missing
 *   </block-index>
 *
 * Groups: a table may hold several tbody, each starting with a heading row, a tr whose only cell is a th[scope="rowgroup"] (it may hold a link, which
 * the author gives tabindex="-1": the block moves between data rows only, so it is a way for a pointer, and the page's own navigation is the keyboard's).
 * A heading row is not a data row: it is never matched by the search, never counted, never an item of the arrows and has no preview. The block hides it
 * (with `hidden`, written and removed by it) while no row of its tbody is shown, so a group with no match hides with its heading.
 *
 * Rows: one Tab stop. The roving item of a row is the first a[href] of its row (core/roving.js, focus mode): Up, Down,
 * Home, End and the Page keys move between the rows shown (no `hidden` on or above them, not display: none; a closed dialog
 * around the block does not count, so the tab stop is written before it opens); Enter is the link's own. A row that is not drawn (its own
 * `hidden`, an ancestor's, display: none) is never an item, never focused and never matched. Down in the search goes to the first
 * drawn row; Up on the first drawn row goes back to the search.
 *
 * Search: each `input` of the search filters the body rows by their text (case-insensitive, white space collapsed, the preview
 * button's text left out). A row that does not match gets `hidden`, written by the block and removed by it; a row the author hid stays
 * hidden and is not counted. `count` reads the rows shown; the state `filtered` is on while the query is not empty, and the count is
 * announced (core/live.js).
 *
 * Preview: a row's template is cloned into the preview part when it opens and the part is emptied when it closes. The part is a
 * popover="manual" (set if it is not), anchored to the row (core/popup.js) and one layer of the document's stack (core/dismiss.js,
 * with escape off), whose anchor is the row: a press outside the row and the preview, or focus leaving both, closes it. Escape is
 * the block's, in the bubble phase of the document: while a layer is open inside the preview (:popover-open or dialog[open]: a
 * popover, a dialog, a menu, a select's list) Escape is that layer's; with none, the first Escape closes only the preview, in a
 * modal dialog too. Focus on a row's item from the
 * keyboard or a script opens its preview at once, and reveals the whole row; focus that a mouse or pen press gives it opens nothing.
 * A mouse or a pen resting on a row opens it after `delay` ms, but only where it sits beside the row (the page keeps columns free for it, site/site.css):
 * with no room at its side hover opens nothing, and focus or the preview button open it IN FLOW: the block takes `popover` off the part and puts it in
 * a row (tr[data-part=preview-row], never a data row) right under its row, which pushes the rows below down, so a keyboard moving down the list loses none
 * of them; closing puts it back as a closed popover and removes the row. State `field` says there is room beside the rows (it hides the Preview button for a mouse). A press cancels a pending hover open; a
 * pointerover made by a scroll under a resting pointer opens nothing. Leaving the row and the preview closes a preview the pointer
 * opened after `delay` ms, so the gap can be crossed; entering the preview cancels any pending open and close. A touch opens nothing
 * by hovering: the preview button does (a click toggles it). The latest of these wins. It closes when its row leaves view
 * (checked at each scroll, against the viewport and every box that clips the row). After Escape the same row opens again only once the pointer has left it or focus has moved to another row.
 * Closing with focus inside the preview by Escape or the button puts focus back on the row's item. Tab from the row reaches the
 * preview's controls (it comes after the table) and leaves past them: nothing traps. State `previewing` while it is open.
 */
import { UIElement } from '../../core/element.js';
import { roving } from '../../core/roving.js';
import { anchorPopup } from '../../core/popup.js';
import { dismissable } from '../../core/dismiss.js';
import { announce } from '../../core/live.js';

/** Drawn now: no `hidden` on it or above it, and a box. @param {Element} el */
const drawn = (el) => !el.closest('[hidden]') && el.getClientRects().length > 0;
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
/** A group heading: a row whose cell is a th[scope=rowgroup] (see the header). @param {HTMLTableRowElement} row */
const isHeading = (row) => !!row.querySelector(':scope > th[scope="rowgroup"]');
/** The row the block makes under a data row to hold its preview in flow: no data row, never counted, matched or reached. @param {HTMLTableRowElement} row */
const isPreviewRow = (row) => row.matches('[data-part="preview-row"]');
/** The row's text without the preview button's, lower case, white space collapsed. @param {HTMLTableRowElement} row */
const textOf = (row) => {
  let s = '';
  const walk = row.ownerDocument.createTreeWalker(row, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) if (!n.parentElement?.closest('[data-part="preview-button"]')) s += ` ${n.nodeValue}`;
  return s.replace(/\s+/g, ' ').trim().toLowerCase();
};

export class BlockIndex extends UIElement {
  static props = { delay: { type: Number, default: 150 } };
  static parts = { preview: { tag: 'div', at: 'end', attrs: { class: 'preview', popover: 'manual' } } };

  /** @type {HTMLTableRowElement | null} The row whose preview is open. */
  #row = null;
  /** @type {'focus' | 'pointer' | 'button' | null} What opened it. */
  #by = null;
  /** @type {(() => void) | null} Takes the open preview off the document's stack. */
  #undismiss = null;
  /** @type {(() => void) | null} Releases the open preview's anchor. */
  #release = null;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  #openTimer;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  #closeTimer;
  /** @type {HTMLTableRowElement | null} The row closed by Escape, which the pointer does not open again until it leaves it. */
  #quiet = null;
  /** Rows the block hid. @type {WeakSet<HTMLTableRowElement>} */
  #hid = new WeakSet();
  #query = '';
  /** True from a press on the block to the end of its task: focus that a press gives a row opens nothing, so a preview cannot open under the
   *  pointer between the press and the release and take the click from the link (a mouse rests there, and opens it after the delay). */
  #pressing = false;
  /** Whether the open preview sits beside its row (true) or is in flow under it (false). */
  #beside = false;
  /** The row made to hold the open preview in flow, or null while it is a popover. @type {HTMLTableRowElement | null} */
  #flow = null;
  /** Whether a preview would sit beside its row here (state `field`): the columns the block keeps free, or room at the table's end. */
  #field = false;
  /** Where the pointer last moved, in the viewport: a pointerover at the same point was made by a scroll under a resting pointer. */
  #at = '';

  /** True while #close puts focus back on the row's item, so that focus does not open the preview again. */
  #refocusing = false;

  get #search() { return /** @type {any} */ (this.querySelector(':scope > [data-part="search"]')); }
  get #table() { return /** @type {HTMLTableElement | null} */ (this.querySelector(':scope > table[data-part="table"]')); }
  /** Every body row, drawn or not. @returns {HTMLTableRowElement[]} */
  get #rows() { const t = this.#table; return t ? [...t.tBodies].flatMap((b) => [...b.rows]).filter((r) => !isHeading(r) && !isPreviewRow(r)) : []; }
  /** The group heading rows, by tbody. @returns {[HTMLTableRowElement, HTMLTableRowElement[]][]} */
  get #groups() { const t = this.#table; return t ? [...t.tBodies].map((b) => [...b.rows]).map((rows) => /** @type {[HTMLTableRowElement, HTMLTableRowElement[]]} */ ([rows.find(isHeading), rows.filter((r) => !isHeading(r) && !isPreviewRow(r))])).filter(([h]) => !!h) : []; }
  /** @param {HTMLTableRowElement} row @returns {HTMLElement | null} */
  #itemOf(row) { return /** @type {HTMLElement | null} */ (row.querySelector('a[href]') ?? null); }
  /** The rows shown: drawn and matched. */
  get count() { return this.#rows.filter(shown).length; }
  /** The row whose preview is open, or null. */
  get previewRow() { return this.#row; }

  connected() {
    const items = () => /** @type {HTMLElement[]} */ (this.#rows.filter(shown).map((r) => this.#itemOf(r)).filter(Boolean));
    const rowOf = (/** @type {EventTarget | null} */ t) => {
      const table = this.#table, el = t instanceof Element ? t : null;
      const row = /** @type {HTMLTableRowElement | null} */ (el?.closest('tr') ?? null);
      return row && table && row.parentElement?.parentElement === table && row.parentElement.localName === 'tbody' && !isHeading(row) && !isPreviewRow(row) && shown(row) ? row : null;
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
    this.#syncField();
    this.effect(() => { if (typeof ResizeObserver !== 'function') return undefined; let raf = 0; const ro = new ResizeObserver(() => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => this.#syncField()); }); ro.observe(this); return () => { cancelAnimationFrame(raf); ro.disconnect(); }; });

    this.listen(this, 'input', (/** @type {Event} */ e) => { const s = this.#search; if (s && s.contains(/** @type {Node} */ (e.target))) this.#filter(String(s.value ?? ''), true); });
    this.#filter(String(this.#search?.value ?? ''), false);

    this.listen(this, 'focusin', (/** @type {FocusEvent} */ e) => {
      const row = rowOf(e.target);
      if (!row || e.target !== this.#itemOf(row) || this.#refocusing || this.#pressing) return;
      // The browser reveals the link only: reveal the whole row, by the least amount, so its ring is not cut at a scroller's edge.
      row.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      this.#clearTimers(); this.#quiet = null; this.#open(row, 'focus');
    });

    // A press cancels a pending hover open: the preview must not open under the pointer between press and release.
    this.listen(this, 'pointerdown', () => { clearTimeout(this.#openTimer); this.#pressing = true; setTimeout(() => { this.#pressing = false; }); });
    // A scroll anywhere (capture: scroll does not bubble) that takes the open preview's row out of view closes it.
    this.listen(this.ownerDocument, 'scroll', () => { if (this.#row && !inView(this.#row)) this.#close(null); }, { capture: true, passive: true });
    this.listen(this.ownerDocument, 'pointermove', (/** @type {PointerEvent} */ e) => { this.#at = `${e.clientX},${e.clientY}`; }, { capture: true });
    // Escape in the bubble phase of the document, not dismiss.js's capture: a layer open inside the preview (a ui-select's list) takes
    // its Escape first and stops it. preventDefault keeps a modal dialog around the block open; its next Escape is the dialog's.
    this.listen(this.ownerDocument, 'keydown', (/** @type {KeyboardEvent} */ e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || !this.#row) return;
      // A layer open inside the preview (a popover, a dialog, a list) takes this Escape from the browser after the dispatch: leave it.
      if (this.#preview(false)?.querySelector(':popover-open, dialog[open]')) return;
      e.preventDefault();
      this.#close('escape');
    });

    this.listen(this, 'click', (/** @type {MouseEvent} */ e) => {
      const button = e.target instanceof Element ? e.target.closest('[data-part="preview-button"]') : null;
      const row = button && rowOf(button);
      if (!row) return;
      this.#clearTimers();
      if (this.#row === row) this.#close('button'); else this.#open(row, 'button');
    });

    this.listen(this, 'pointerover', (/** @type {PointerEvent} */ e) => {
      if (e.pointerType === 'touch') return;
      this.#syncField();
      // Into the preview: keep it, and open no row the pointer grazed on the way.
      if (inPreview(e.target)) { this.#clearTimers(); return; }
      // A scroll under a resting pointer moves rows under it: that is not the person pointing (WebKit fires pointerover then).
      if (`${e.clientX},${e.clientY}` === this.#at) return;
      const row = rowOf(e.target);
      if (row && row === this.#row) { this.#clearTimers(); return; }
      clearTimeout(this.#openTimer);
      if (row && row !== this.#quiet) {
        this.#quiet = null;
        this.#openTimer = setTimeout(() => { if (this.isConnected && drawn(row)) this.#hover(row); }, this.delay);
      } else if (!row) { this.#quiet = null; this.#leave(); }
    });
    this.listen(this, 'pointerout', (/** @type {PointerEvent} */ e) => {
      if (e.pointerType === 'touch') return;
      const to = /** @type {Node | null} */ (e.relatedTarget);
      if (to && this.contains(to)) return; // pointerover of what it entered decides
      clearTimeout(this.#openTimer);
      this.#quiet = null;
      this.#leave();
    });
  }

  /** Whether a preview has room beside its row: the room right of the table for the preview's width and its gap, as the page leaves it (the columns it keeps free, or the viewport's).
   *  It only shows or hides the preview button for a pointer that can hover; the preview itself is placed by CSS and measured when it opens. */
  #syncField() {
    const table = this.#table, part = this.#preview(false);
    let field = false;
    if (table && part && !this.#flow) {
      const cs = getComputedStyle(part), w = parseFloat(cs.width), gap = parseFloat(cs.marginLeft) || 0;
      field = Number.isFinite(w) && table.getBoundingClientRect().right + gap + w <= this.ownerDocument.documentElement.clientWidth + 0.5;
    } else if (this.#flow) field = this.#field;
    this.#field = field;
    this.state('field', field);
  }

  disconnected() { this.#clearTimers(); this.#close(null); }

  /** A pointer rests on a row: its preview opens only where it sits beside the row. Folded under or over it, it would cover the rows
   *  the pointer goes on to, so hover opens nothing there (keyboard focus and the preview button do). @param {HTMLTableRowElement} row */
  #hover(row) {
    if (this.#row && !this.#beside) return; // one row folds, so do its neighbours, which share its right edge
    this.#open(row, 'pointer');
    if (this.#row === row && this.#by === 'pointer' && !this.#beside) { this.#close(null); this.#quiet = row; }
  }

  #clearTimers() { clearTimeout(this.#openTimer); clearTimeout(this.#closeTimer); }

  /** The pointer left the row and the preview: a preview it opened closes after the delay. */
  #leave() {
    if (this.#by !== 'pointer') return;
    clearTimeout(this.#closeTimer);
    this.#closeTimer = setTimeout(() => { if (this.#by === 'pointer') this.#close(null); }, this.delay);
  }

  /** The preview part; `make` creates it when the author wrote none. @param {boolean} make @returns {HTMLElement | null} */
  #preview(make) {
    const held = this.#flow?.querySelector('.preview');
    if (held) return /** @type {HTMLElement} */ (held);
    const own = /** @type {HTMLElement | null} */ (this.querySelector(':scope > [data-part="preview"]'));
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
    if (say) announce(q ? `${this.count} shown` : 'All shown');
  }

  /** @param {HTMLTableRowElement} row @param {'focus' | 'pointer' | 'button'} by */
  #open(row, by) {
    if (this.#row === row) { if (by !== 'pointer') this.#by = by; return; }
    this.#close(null);
    const template = /** @type {HTMLTemplateElement | null} */ (row.querySelector('template[data-part="preview"]'));
    if (!template || !drawn(row)) return;
    const preview = /** @type {HTMLElement} */ (this.#preview(true));
    if (preview.getAttribute('popover') !== 'manual') preview.setAttribute('popover', 'manual');
    preview.replaceChildren(template.content.cloneNode(true));
    const release = anchorPopup(preview, row);
    try { preview.showPopover(); } catch { release(); preview.replaceChildren(); return; }
    this.#row = row;
    this.#by = by;
    this.#release = release;
    const p = preview.getBoundingClientRect(), r = row.getBoundingClientRect();
    this.#beside = p.left >= r.right - 0.5;
    if (!this.#beside && by !== 'pointer') this.#intoFlow(row, preview);
    this.#undismiss = dismissable(preview, { escape: false, anchor: row, onDismiss: (reason) => { this.#undismiss = null; this.#close(reason); } });
    this.state('previewing', true);
  }

  /** No room beside the row: the preview leaves the top layer and stands in a row of its own under its row, which pushes the rows below it down, so
   *  it hides none of them from a keyboard moving down the list. @param {HTMLTableRowElement} row @param {HTMLElement} preview */
  #intoFlow(row, preview) {
    const doc = this.ownerDocument;
    const tr = doc.createElement('tr'), td = doc.createElement('td');
    tr.setAttribute('data-part', 'preview-row');
    td.colSpan = Math.max(1, [...(this.#table?.tHead?.rows[0]?.cells ?? [])].length);
    tr.append(td);
    try { preview.hidePopover(); } catch { /* not open */ }
    this.#release?.(); this.#release = null;
    preview.removeAttribute('popover');
    row.after(tr);
    td.append(preview);
    this.#flow = tr;
  }

  /** @param {'escape' | 'outside' | 'focus' | 'button' | null} reason */
  #close(reason) {
    const row = this.#row;
    if (!row) return;
    const preview = this.#preview(false);
    const held = !!preview && preview.contains(this.ownerDocument.activeElement);
    this.#row = null;
    this.#by = null;
    clearTimeout(this.#closeTimer);
    this.#undismiss?.();
    this.#undismiss = null;
    if (reason === 'escape') this.#quiet = row;
    if (preview) {
      try { if (preview.matches(':popover-open')) preview.hidePopover(); } catch { /* not a popover any more */ }
      preview.replaceChildren();
      if (this.#flow) { preview.setAttribute('popover', 'manual'); this.append(preview); this.#flow.remove(); this.#flow = null; }
    }
    this.#release?.();
    this.#release = null;
    this.state('previewing', false);
    if (held && (reason === 'escape' || reason === 'button') && drawn(row)) {
      this.#refocusing = true;
      try { this.#itemOf(row)?.focus(); } finally { this.#refocusing = false; }
    }
  }
}
