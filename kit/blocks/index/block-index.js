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
 * Rows: one Tab stop. The roving item of a row is the first a[href] of its first cell (core/roving.js, focus mode): Up, Down,
 * Home, End and the Page keys move between the rows that are drawn; Enter is the link's own. A row that is not drawn (its own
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
 * the block's, in the bubble phase of the document: a layer open inside the preview that stops its Escape (a ui-select's list)
 * closes first, and otherwise the first Escape closes only the preview, in a modal dialog too. Focus on a row's item from the
 * keyboard or a script opens its preview at once; focus that a press gives it opens nothing (the pointer's delay does). A mouse or a
 * pen over a row opens it after `delay` ms; leaving the row and the preview closes a preview the pointer opened after `delay` ms,
 * so the gap between them can be crossed. A touch opens nothing by hovering: the preview button does (a click toggles it). The
 * latest of these wins. After Escape the same row opens again only once the pointer has left it or focus has moved to another row.
 * Closing with focus inside the preview by Escape or the button puts focus back on the row's item. Tab from the row reaches the
 * preview's controls (it comes after the table) and leaves past them: nothing traps. State `previewing` while it is open.
 */
import { UIElement } from '../../core/element.js';
import { roving } from '../../core/roving.js';
import { anchorPopup } from '../../core/popup.js';
import { dismissable } from '../../core/dismiss.js';
import { announce } from '../../core/live.js';

/** @param {Element} el */
const drawn = (el) => !el.closest('[hidden]') && el.getClientRects().length > 0;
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
  /** True while #close puts focus back on the row's item, so that focus does not open the preview again. */
  #refocusing = false;

  get #search() { return /** @type {any} */ (this.querySelector(':scope > [data-part="search"]')); }
  get #table() { return /** @type {HTMLTableElement | null} */ (this.querySelector(':scope > table[data-part="table"]')); }
  /** Every body row, drawn or not. @returns {HTMLTableRowElement[]} */
  get #rows() { const t = this.#table; return t ? [...t.tBodies].flatMap((b) => [...b.rows]) : []; }
  /** @param {HTMLTableRowElement} row @returns {HTMLElement | null} */
  #itemOf(row) { return /** @type {HTMLElement | null} */ (row.cells[0]?.querySelector('a[href]') ?? null); }
  /** The rows shown: drawn and matched. */
  get count() { return this.#rows.filter(drawn).length; }
  /** The row whose preview is open, or null. */
  get previewRow() { return this.#row; }

  connected() {
    const items = () => /** @type {HTMLElement[]} */ (this.#rows.filter(drawn).map((r) => this.#itemOf(r)).filter(Boolean));
    const rowOf = (/** @type {EventTarget | null} */ t) => {
      const table = this.#table, el = t instanceof Element ? t : null;
      const row = /** @type {HTMLTableRowElement | null} */ (el?.closest('tr') ?? null);
      return row && table && row.parentElement?.parentElement === table && row.parentElement.localName === 'tbody' && drawn(row) ? row : null;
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

    this.listen(this, 'input', (/** @type {Event} */ e) => { const s = this.#search; if (s && s.contains(/** @type {Node} */ (e.target))) this.#filter(String(s.value ?? ''), true); });
    this.#filter(String(this.#search?.value ?? ''), false);

    this.listen(this, 'focusin', (/** @type {FocusEvent} */ e) => {
      const row = rowOf(e.target);
      if (row && e.target === this.#itemOf(row) && !this.#refocusing && !this.#pressing) { this.#clearTimers(); this.#quiet = null; this.#open(row, 'focus'); }
    });

    this.listen(this, 'pointerdown', () => { this.#pressing = true; setTimeout(() => { this.#pressing = false; }); });
    // Escape in the bubble phase of the document, not dismiss.js's capture: a layer open inside the preview (a ui-select's list) takes
    // its Escape first and stops it. preventDefault keeps a modal dialog around the block open; its next Escape is the dialog's.
    this.listen(this.ownerDocument, 'keydown', (/** @type {KeyboardEvent} */ e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || !this.#row) return;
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
      if (inPreview(e.target)) { clearTimeout(this.#closeTimer); return; }
      const row = rowOf(e.target);
      if (row && row === this.#row) { this.#clearTimers(); return; }
      clearTimeout(this.#openTimer);
      if (row && row !== this.#quiet) {
        this.#quiet = null;
        this.#openTimer = setTimeout(() => { if (this.isConnected && drawn(row)) this.#open(row, 'pointer'); }, this.delay);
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

  disconnected() { this.#clearTimers(); this.#close(null); }

  #clearTimers() { clearTimeout(this.#openTimer); clearTimeout(this.#closeTimer); }

  /** The pointer left the row and the preview: a preview it opened closes after the delay. */
  #leave() {
    if (this.#by !== 'pointer') return;
    clearTimeout(this.#closeTimer);
    this.#closeTimer = setTimeout(() => { if (this.#by === 'pointer') this.#close(null); }, this.delay);
  }

  /** The preview part; `make` creates it when the author wrote none. @param {boolean} make @returns {HTMLElement | null} */
  #preview(make) {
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
    this.state('filtered', !!q);
    if (this.#row && !drawn(this.#row)) this.#close(null);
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
    clearTimeout(this.#closeTimer);
    this.#undismiss?.();
    this.#undismiss = null;
    if (reason === 'escape') this.#quiet = row;
    if (preview) {
      try { if (preview.matches(':popover-open')) preview.hidePopover(); } catch { /* not a popover any more */ }
      preview.replaceChildren();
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
